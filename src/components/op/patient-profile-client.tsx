"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  CheckCircle2,
  Eye,
  FileText,
  FlaskConical,
  Loader2,
  Pill,
  Plus,
  Printer,
  ReceiptText,
  Search,
  Send,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  BillTypeBadge,
  LabStatusBadge,
  PaymentStatusBadge,
  RefNoPill,
  VisitStatusBadge,
} from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import {
  cn,
  formatDate,
  formatDateTime,
  formatINR,
  GENDER_LABELS,
} from "@/lib/utils";
import type {
  Bill,
  BillItem,
  Doctor,
  HospitalSettings,
  IpAdmission,
  LabOrderItem,
  LabReport,
  LabTest,
  Patient,
  Visit,
} from "@/types/hospital";

export type PatientVisitRow = Visit & {
  doctors: Doctor | null;
};

export type PatientBillRow = Bill & {
  bill_items: BillItem[];
};

export type PatientLabOrderRow = {
  id: string;
  order_number: string;
  bill_id: string | null;
  status: string;
  payment_status: string;
  clinical_notes: string | null;
  sent_at: string | null;
  created_at: string;
  lab_order_items: LabOrderItem[];
};

export type PatientPharmacySaleRow = {
  id: string;
  sale_number: string;
  bill_id: string | null;
  prescribing_doctor: string | null;
  created_at: string;
  pharmacy_sale_items: {
    id: string;
    medicine_name_snapshot: string;
    form_snapshot: string;
    strength_snapshot: string;
    quantity: number;
    unit_price_snapshot: number;
    line_total: number;
  }[];
};

export type PatientReportWithUrl = LabReport & {
  signed_url: string | null;
};

export function PatientProfileClient({
  patient,
  settings,
  doctors,
  visits,
  bills,
  labOrders,
  reports: initialReports,
  pharmacySales,
  ipAdmissions,
}: {
  patient: Patient;
  settings: HospitalSettings;
  doctors: Doctor[];
  visits: PatientVisitRow[];
  bills: PatientBillRow[];
  labOrders: PatientLabOrderRow[];
  reports: PatientReportWithUrl[];
  pharmacySales: PatientPharmacySaleRow[];
  ipAdmissions: (IpAdmission & { doctors: Pick<Doctor, "name"> | null })[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState("lab-tests");
  const [reports, setReports] = React.useState<PatientReportWithUrl[]>(initialReports);

  // Latest doctor for header letterhead (video sketch!)
  const latestVisit = visits[0] ?? null;
  const headerDoctor = latestVisit?.doctors ?? doctors[0] ?? null;

  // Test shortcut search state
  const [testQuery, setTestQuery] = React.useState("");
  const [testResults, setTestResults] = React.useState<LabTest[]>([]);
  const [testLoading, setTestLoading] = React.useState(false);
  const [testDropdownOpen, setTestDropdownOpen] = React.useState(false);
  const [testActiveIdx, setTestActiveIdx] = React.useState(0);
  const [selectedTests, setSelectedTests] = React.useState<LabTest[]>([]);
  const [discount, setDiscount] = React.useState("0");
  const [paymentStatus, setPaymentStatus] = React.useState<"paid" | "pending">("paid");
  const [paymentMethod, setPaymentMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [clinicalNotes, setClinicalNotes] = React.useState("");
  const [creatingLab, setCreatingLab] = React.useState(false);
  const [sendingOrderId, setSendingOrderId] = React.useState<string | null>(null);
  const [payingBillId, setPayingBillId] = React.useState<string | null>(null);
  const [lastCreatedLab, setLastCreatedLab] = React.useState<{
    billId: string;
    orderId: string;
    sent: boolean;
  } | null>(null);

  // Preview modal for single report
  const [previewReport, setPreviewReport] = React.useState<PatientReportWithUrl | null>(null);

  // New Visit Dialog
  const [visitDialogOpen, setVisitDialogOpen] = React.useState(false);
  const [visitDoctorId, setVisitDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [visitComplaint, setVisitComplaint] = React.useState("");
  const [visitPayStatus, setVisitPayStatus] = React.useState<"paid" | "pending">("paid");
  const [visitPayMethod, setVisitPayMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [creatingVisit, setCreatingVisit] = React.useState(false);

  // IP Admission Dialog
  const [ipDialogOpen, setIpDialogOpen] = React.useState(false);
  const [ipWard, setIpWard] = React.useState("");
  const [ipBed, setIpBed] = React.useState("");
  const [ipDiagnosis, setIpDiagnosis] = React.useState("");
  const [ipDoctorId, setIpDoctorId] = React.useState(headerDoctor?.id ?? "");
  const [savingIp, setSavingIp] = React.useState(false);

  const searchBoxRef = React.useRef<HTMLDivElement>(null);
  const testInputRef = React.useRef<HTMLInputElement>(null);

  // Sync reports when server refreshes
  React.useEffect(() => {
    setReports(initialReports);
  }, [initialReports]);

  // Realtime listener for new lab reports uploaded for THIS patient!
  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`patient-${patient.id}-reports`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "lab_reports",
          filter: `patient_id=eq.${patient.id}`,
        },
        () => {
          toast.success("New lab report received — ready to print");
          router.refresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "lab_orders",
          filter: `patient_id=eq.${patient.id}`,
        },
        () => router.refresh()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [patient.id, router]);

  // Close dropdown on outside click
  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setTestDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Live shortcut / prefix lab test search via Postgres RPC
  React.useEffect(() => {
    const q = testQuery.trim();
    const timer = setTimeout(async () => {
      setTestLoading(true);
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("search_lab_tests", { p_query: q });
        const selectedSet = new Set(selectedTests.map((t) => t.id));
        const rows = ((data ?? []) as LabTest[]).filter((t) => !selectedSet.has(t.id));
        setTestResults(rows);
        setTestActiveIdx(0);
      } finally {
        setTestLoading(false);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [testQuery, selectedTests]);

  const addTest = (test: LabTest) => {
    setSelectedTests((prev) =>
      prev.some((t) => t.id === test.id) ? prev : [...prev, test]
    );
    setTestQuery("");
    setTestActiveIdx(0);
    testInputRef.current?.focus();
  };

  const removeTest = (id: string) => {
    setSelectedTests((prev) => prev.filter((t) => t.id !== id));
  };

  const subtotal = selectedTests.reduce((s, t) => s + Number(t.price), 0);
  const discountNum = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const grandTotal = Math.max(subtotal - discountNum, 0);

  const handleCreateLabOrder = async (sendNow: boolean) => {
    if (selectedTests.length === 0) {
      toast.error("Add at least one lab test first");
      return;
    }
    setCreatingLab(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_lab_order_and_bill", {
        p_patient_id: patient.id,
        p_visit_id: latestVisit?.id ?? undefined,
        p_test_ids: selectedTests.map((t) => t.id),
        p_discount: discountNum,
        p_payment_method: paymentMethod,
        p_payment_status: paymentStatus,
        p_send_now: sendNow,
        p_clinical_notes: clinicalNotes.trim() || undefined,
      });

      if (error) {
        toast.error(error.message || "Could not create lab bill");
        return;
      }

      const payload = data as unknown as {
        order: { id: string; order_number: string };
        bill: { id: string; bill_number: string };
      };
      setLastCreatedLab({
        billId: payload.bill.id,
        orderId: payload.order.id,
        sent: sendNow,
      });
      setSelectedTests([]);
      setDiscount("0");
      setClinicalNotes("");
      toast.success(
        sendNow
          ? `Lab Bill ${payload.bill.bill_number} created & sent to Lab`
          : `Lab Bill ${payload.bill.bill_number} ready to print`
      );
      router.refresh();
    } finally {
      setCreatingLab(false);
    }
  };

  const handleSendOrder = async (orderId: string) => {
    setSendingOrderId(orderId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("send_lab_order", {
        p_lab_order_id: orderId,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Order sent to Laboratory queue");
      if (lastCreatedLab?.orderId === orderId) {
        setLastCreatedLab({ ...lastCreatedLab, sent: true });
      }
      router.refresh();
    } finally {
      setSendingOrderId(null);
    }
  };

  const handleMarkBillPaid = async (billId: string, method: "cash" | "upi" | "card") => {
    setPayingBillId(billId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_bill_paid", {
        p_bill_id: billId,
        p_payment_method: method,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Payment marked paid (${method.toUpperCase()})`);
      router.refresh();
    } finally {
      setPayingBillId(null);
    }
  };

  const handleCreateRepeatVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitDoctorId) return;
    setCreatingVisit(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_repeat_op_visit", {
        p_patient_id: patient.id,
        p_doctor_id: visitDoctorId,
        p_chief_complaint: visitComplaint.trim() || undefined,
        p_payment_method: visitPayMethod,
        p_payment_status: visitPayStatus,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      const res = data as unknown as { bill: { bill_number: string; id: string } };
      toast.success(`New visit created — Bill ${res.bill.bill_number}`);
      setVisitDialogOpen(false);
      setVisitComplaint("");
      router.refresh();
    } finally {
      setCreatingVisit(false);
    }
  };

  const handleSaveIpAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ipWard.trim()) {
      toast.error("Enter ward or room number");
      return;
    }
    setSavingIp(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("ip_admissions").insert({
        patient_id: patient.id,
        doctor_id: ipDoctorId || null,
        ward_room: ipWard.trim(),
        bed_no: ipBed.trim(),
        diagnosis: ipDiagnosis.trim(),
        status: "admitted",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("IP admission saved");
      setIpDialogOpen(false);
      setIpWard("");
      setIpBed("");
      setIpDiagnosis("");
      router.refresh();
    } finally {
      setSavingIp(false);
    }
  };

  const activeAdmission = ipAdmissions.find((a) => a.status === "admitted") ?? null;

  return (
    <div className="space-y-5">
      {/* =================================================================
          EXACT VIDEO-SKETCHED OP LETTERHEAD & PATIENT HEADER STRIP
         ================================================================= */}
      <Card className="overflow-hidden">
        {/* Top Letterhead Row */}
        <div className="flex flex-col gap-4 border-b border-border bg-white px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <img
              src="/brand/logo-mark.png"
              alt="Swetha Hospitals"
              className="mt-0.5 h-10 w-auto shrink-0 object-contain"
            />
            <div>
              <h2 className="text-base font-semibold tracking-tight text-brand-ink">
                {settings.hospital_name}
              </h2>
              <div className="mt-0.5 space-y-0.5 text-[11px] text-muted-foreground leading-snug">
                <p>{settings.address_line_1}</p>
                <p>{settings.address_line_2}</p>
                <p>{settings.address_line_3}</p>
              </div>
            </div>
          </div>

          {headerDoctor && (
            <div className="sm:text-right border-t border-border pt-3 sm:border-t-0 sm:pt-0">
              <p className="text-sm font-semibold text-brand-ink">
                {headerDoctor.name}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {headerDoctor.qualifications || headerDoctor.specialization}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {headerDoctor.specialization}
              </p>
              {headerDoctor.registration_no && (
                <p className="mt-1 inline-flex items-center rounded border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] font-medium text-foreground">
                  Reg No: {headerDoctor.registration_no}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Patient Strip: Ref No | Name | Ph. No | M/F | Age | Lab | Medic | IP Details */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 bg-[#f7f9f9] px-5 py-3.5 sm:grid-cols-4 lg:grid-cols-[auto_1.4fr_1fr_auto_auto_auto] lg:items-center">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Ref No
            </p>
            <RefNoPill refNo={patient.ref_no} className="mt-0.5" />
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Name
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
              {patient.name}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Ph. No
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground tabular-nums">
              {patient.phone}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              M / F
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground">
              {patient.gender} ({GENDER_LABELS[patient.gender] ?? patient.gender})
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Age
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground tabular-nums">
              {patient.age}
            </p>
          </div>

          {/* Right Quick Section Buttons: Lab | Medic | IP Details */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1 flex flex-wrap items-center gap-1.5 lg:justify-end pt-1 lg:pt-0">
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "reports"
                  ? "border-brand-teal bg-brand-teal text-white"
                  : "border-border bg-white text-foreground hover:bg-muted"
              )}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Lab
              <span
                className={cn(
                  "rounded px-1 text-[10px] tabular-nums",
                  activeTab === "reports"
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {reports.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("medic")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "medic"
                  ? "border-brand-teal bg-brand-teal text-white"
                  : "border-border bg-white text-foreground hover:bg-muted"
              )}
            >
              <Pill className="h-3.5 w-3.5" />
              Medic
              <span
                className={cn(
                  "rounded px-1 text-[10px] tabular-nums",
                  activeTab === "medic"
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {pharmacySales.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("ip")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                activeTab === "ip"
                  ? "border-brand-teal bg-brand-teal text-white"
                  : activeAdmission
                    ? "border-brand-orange/40 bg-brand-orange-soft text-[#b53a07]"
                    : "border-border bg-white text-muted-foreground hover:bg-muted"
              )}
            >
              <BedDouble className="h-3.5 w-3.5" />
              IP: {ipAdmissions.length > 0 ? (activeAdmission ? "Admitted" : `${ipAdmissions.length}`) : "No details"}
            </button>
          </div>
        </div>

        {/* Utility Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-white px-5 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {latestVisit && (
              <>
                <span>Latest visit: {formatDate(latestVisit.visit_date)}</span>
                <VisitStatusBadge status={latestVisit.status} />
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {latestVisit && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/print/op-sheet/${latestVisit.id}`}>
                  <FileText className="h-3.5 w-3.5" />
                  Print OP Sheet
                </Link>
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setVisitDialogOpen(true)}>
              <Stethoscope className="h-3.5 w-3.5" />
              New Visit
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Tabbed Workspace */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="lab-tests">
            <Plus className="h-3.5 w-3.5" />
            Add Lab Tests
          </TabsTrigger>
          <TabsTrigger value="reports">
            <FlaskConical className="h-3.5 w-3.5" />
            Lab Reports ({reports.length})
          </TabsTrigger>
          <TabsTrigger value="medic">
            <Pill className="h-3.5 w-3.5" />
            Medicines ({pharmacySales.length})
          </TabsTrigger>
          <TabsTrigger value="receipts">
            <ReceiptText className="h-3.5 w-3.5" />
            Bills &amp; Receipts ({bills.length})
          </TabsTrigger>
          <TabsTrigger value="ip">
            <BedDouble className="h-3.5 w-3.5" />
            IP Details ({ipAdmissions.length})
          </TabsTrigger>
        </TabsList>

        {/* ---------------- TAB 1: ADD LAB TESTS (BILL #2 + SEND TO LAB) ---------------- */}
        <TabsContent value="lab-tests" className="space-y-5">
          {lastCreatedLab && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-teal/25 bg-brand-teal-soft px-4 py-3">
              <div className="flex items-center gap-2.5 text-sm text-brand-teal font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {lastCreatedLab.sent
                    ? "Lab bill created and sent to Laboratory queue."
                    : "Lab bill created. Print it and click Send to Lab after payment."}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/print/bill/${lastCreatedLab.billId}`}>
                    <Printer className="h-3.5 w-3.5" />
                    Print Lab Bill
                  </Link>
                </Button>
                {!lastCreatedLab.sent && (
                  <Button
                    size="sm"
                    variant="orange"
                    disabled={sendingOrderId === lastCreatedLab.orderId}
                    onClick={() => handleSendOrder(lastCreatedLab.orderId)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send to Lab
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr] items-start">
            <Card>
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle>Search &amp; Add Lab Tests</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Type a shortcut code like <span className="font-mono font-semibold text-foreground">CUE</span> or even <span className="font-mono font-semibold text-foreground">C</span> — full name and price load automatically.
                </p>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                <div ref={searchBoxRef} className="relative">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      ref={testInputRef}
                      value={testQuery}
                      onFocus={() => setTestDropdownOpen(true)}
                      onChange={(e) => {
                        setTestQuery(e.target.value);
                        setTestDropdownOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (!testDropdownOpen || testResults.length === 0) return;
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setTestActiveIdx((i) => (i + 1) % testResults.length);
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setTestActiveIdx((i) => (i - 1 + testResults.length) % testResults.length);
                        } else if (e.key === "Enter") {
                          e.preventDefault();
                          const chosen = testResults[testActiveIdx] ?? testResults[0];
                          if (chosen) addTest(chosen);
                        } else if (e.key === "Escape") {
                          setTestDropdownOpen(false);
                        }
                      }}
                      placeholder="Type shortcut or test name (e.g. CUE, CBC, RBS, LFT)..."
                      className="h-10 pl-9 pr-9"
                    />
                    {testLoading && (
                      <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                    )}
                  </div>

                  {testDropdownOpen && testResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-72 overflow-y-auto rounded-lg border border-border bg-white shadow-md">
                      <ul className="divide-y divide-border/70">
                        {testResults.map((t, idx) => (
                          <li key={t.id}>
                            <button
                              type="button"
                              onMouseEnter={() => setTestActiveIdx(idx)}
                              onClick={() => addTest(t)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                                idx === testActiveIdx
                                  ? "bg-brand-teal-soft"
                                  : "hover:bg-muted/50"
                              )}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Badge variant="outline" className="font-mono font-semibold shrink-0">
                                  {t.short_code}
                                </Badge>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-foreground">
                                    {t.full_name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground">
                                    {t.category} · {t.sample_type}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 text-sm font-semibold text-brand-teal tabular-nums">
                                {formatINR(t.price)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Selected Tests Table */}
                {selectedTests.length === 0 ? (
                  <EmptyState
                    icon={FlaskConical}
                    title="No tests added yet"
                    description="Start typing a shortcut code above and press Enter to add tests."
                  />
                ) : (
                  <div className="rounded-lg border border-border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Code</TableHead>
                          <TableHead>Test Name</TableHead>
                          <TableHead className="text-right">Price (Locked)</TableHead>
                          <TableHead className="w-10" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedTests.map((t) => (
                          <TableRow key={t.id}>
                            <TableCell>
                              <span className="font-mono text-xs font-semibold text-brand-ink">
                                {t.short_code}
                              </span>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm font-medium text-foreground">{t.full_name}</p>
                              <p className="text-[11px] text-muted-foreground">{t.category}</p>
                            </TableCell>
                            <TableCell className="text-right font-semibold text-foreground tabular-nums">
                              {formatINR(t.price)}
                            </TableCell>
                            <TableCell className="text-right">
                              <button
                                type="button"
                                onClick={() => removeTest(t.id)}
                                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                                aria-label={`Remove ${t.short_code}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="lab-notes">Clinical Notes for Lab (optional)</Label>
                  <Input
                    id="lab-notes"
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="e.g. Fasting sample, urgent fever panel"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Right Bill #2 Summary Card */}
            <Card className="lg:sticky lg:top-[76px]">
              <div className="border-b border-border bg-muted/40 px-5 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Lab Test Bill</span>
                <span className="text-[11px] text-muted-foreground">Bill 2 of 3</span>
              </div>

              <CardContent className="p-5 space-y-4">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Selected Tests</span>
                    <span className="font-medium tabular-nums">{selectedTests.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="lab-disc" className="text-muted-foreground font-normal">
                      Discount (₹)
                    </Label>
                    <Input
                      id="lab-disc"
                      type="number"
                      min={0}
                      max={subtotal}
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="h-8 w-24 text-right tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-md bg-brand-teal-soft px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-brand-teal">Total Amount</span>
                  <span className="text-lg font-semibold text-brand-teal tabular-nums">
                    {formatINR(grandTotal)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["paid", "pending"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPaymentStatus(s)}
                        className={cn(
                          "h-8 rounded-md border text-xs font-medium capitalize cursor-pointer",
                          paymentStatus === s
                            ? s === "paid"
                              ? "border-brand-teal bg-brand-teal-soft text-brand-teal"
                              : "border-brand-orange bg-brand-orange-soft text-[#b53a07]"
                            : "border-input bg-white text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {paymentStatus === "paid" && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["cash", "upi", "card"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={cn(
                            "h-8 rounded-md border text-xs font-medium uppercase cursor-pointer",
                            paymentMethod === m
                              ? "border-brand-teal bg-brand-teal-soft text-brand-teal"
                              : "border-input bg-white text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-1">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    disabled={creatingLab || selectedTests.length === 0}
                    onClick={() => handleCreateLabOrder(true)}
                  >
                    {creatingLab ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Bill &amp; Send to Lab
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    className="w-full"
                    disabled={creatingLab || selectedTests.length === 0}
                    onClick={() => handleCreateLabOrder(false)}
                  >
                    <Printer className="h-4 w-4" />
                    Save Draft &amp; Print First
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Patient's Existing Lab Orders */}
          {labOrders.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle>Lab Order History</CardTitle>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Tests</TableHead>
                    <TableHead>Order Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {labOrders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold text-foreground">
                          {o.order_number}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatDateTime(o.created_at)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {o.lab_order_items.map((it) => (
                            <Badge key={it.id} variant="outline" className="font-mono">
                              {it.test_code_snapshot}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <LabStatusBadge status={o.status} />
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={o.payment_status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.bill_id && (
                            <Button asChild variant="outline" size="sm">
                              <Link href={`/print/bill/${o.bill_id}`}>
                                <Printer className="h-3.5 w-3.5" />
                                Bill
                              </Link>
                            </Button>
                          )}
                          {o.status === "draft" && (
                            <Button
                              size="sm"
                              variant="orange"
                              disabled={sendingOrderId === o.id}
                              onClick={() => handleSendOrder(o.id)}
                            >
                              {sendingOrderId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              Send
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        {/* ---------------- TAB 2: LAB REPORTS (SINGLE REPORT PRINT!) ---------------- */}
        <TabsContent value="reports" className="space-y-4">
          {reports.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No lab reports uploaded yet"
              description="Once Laboratory marks a test completed and uploads photos, each report appears here automatically for individual printing."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((r, index) => (
                <Card key={r.id} className="overflow-hidden">
                  <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
                        {r.signed_url && r.mime_type.startsWith("image/") ? (
                          <img
                            src={r.signed_url}
                            alt={r.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FileText className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="tabular-nums">
                            Report #{reports.length - index}
                          </Badge>
                          <p className="truncate text-sm font-semibold text-foreground">
                            {r.title}
                          </p>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          Received {formatDateTime(r.report_date)} · {r.file_name}
                        </p>
                        {r.notes && (
                          <p className="mt-1 text-xs text-brand-graphite">
                            Note: {r.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewReport(r)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                      <Button asChild size="sm">
                        <Link href={`/print/report/${r.id}`}>
                          <Printer className="h-3.5 w-3.5" />
                          Print This Report
                        </Link>
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ---------------- TAB 3: MEDICINES (PHARMACY HISTORY) ---------------- */}
        <TabsContent value="medic" className="space-y-4">
          {pharmacySales.length === 0 ? (
            <EmptyState
              icon={Pill}
              title="No pharmacy bills yet"
              description="Medicines dispensed at the Pharmacy counter using this Ref No appear here with dates and bill reprints."
            />
          ) : (
            pharmacySales.map((s) => (
              <Card key={s.id} className="overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border bg-muted/30">
                  <div>
                    <CardTitle className="font-mono text-xs">{s.sale_number}</CardTitle>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDateTime(s.created_at)}
                      {s.prescribing_doctor ? ` · ${s.prescribing_doctor}` : ""}
                    </p>
                  </div>
                  {s.bill_id && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/print/bill/${s.bill_id}`}>
                        <Printer className="h-3.5 w-3.5" />
                        Print Bill
                      </Link>
                    </Button>
                  )}
                </CardHeader>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead>Form</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">MRP</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {s.pharmacy_sale_items.map((it) => (
                      <TableRow key={it.id}>
                        <TableCell className="font-medium text-foreground">
                          {it.medicine_name_snapshot}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            {it.strength_snapshot}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{it.form_snapshot}</Badge>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {it.quantity}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatINR(it.unit_price_snapshot)}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatINR(it.line_total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            ))
          )}
        </TabsContent>

        {/* ---------------- TAB 4: ALL BILLS & RECEIPTS ---------------- */}
        <TabsContent value="receipts">
          <Card className="overflow-hidden">
            {bills.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={ReceiptText} title="No bills yet" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill No</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bills.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold text-foreground">
                          {b.bill_number}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                          {b.notes ?? "—"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <BillTypeBadge type={b.bill_type} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatDateTime(b.created_at)}
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={b.payment_status} />
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatINR(b.grand_total)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.payment_status === "pending" && b.bill_type !== "pharmacy" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={payingBillId === b.id}
                              onClick={() => handleMarkBillPaid(b.id, "cash")}
                            >
                              Mark Paid
                            </Button>
                          )}
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/print/bill/${b.id}`}>
                              <Printer className="h-3.5 w-3.5" />
                              Print
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        {/* ---------------- TAB 5: IP DETAILS (matches video: "No details" when empty) ---------------- */}
        <TabsContent value="ip" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Inpatient admission records linked to #{patient.ref_no}.
            </p>
            <Button size="sm" variant="outline" onClick={() => setIpDialogOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add IP Admission
            </Button>
          </div>

          {ipAdmissions.length === 0 ? (
            <EmptyState
              icon={BedDouble}
              title="No details"
              description="This patient has no inpatient (IP) admission records."
            />
          ) : (
            <div className="space-y-3">
              {ipAdmissions.map((adm) => (
                <Card key={adm.id}>
                  <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={adm.status === "admitted" ? "orange" : "outline"}>
                          {adm.status === "admitted" ? "Currently Admitted" : "Discharged"}
                        </Badge>
                        <p className="text-sm font-semibold text-foreground">
                          {adm.ward_room} {adm.bed_no ? `· Bed ${adm.bed_no}` : ""}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {adm.doctors?.name ?? "—"} · {adm.diagnosis || "No diagnosis recorded"}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Admitted: {formatDateTime(adm.admitted_at)}
                        {adm.discharged_at ? ` · Discharged: ${formatDateTime(adm.discharged_at)}` : ""}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Single Report Full Preview Dialog */}
      <Dialog open={Boolean(previewReport)} onOpenChange={(o) => !o && setPreviewReport(null)}>
        <DialogContent
          className="max-w-3xl"
          onClose={() => setPreviewReport(null)}
        >
          <DialogHeader>
            <DialogTitle>{previewReport?.title}</DialogTitle>
            <DialogDescription>
              #{patient.ref_no} · {patient.name} ·{" "}
              {previewReport ? formatDateTime(previewReport.report_date) : ""}
            </DialogDescription>
          </DialogHeader>

          {previewReport?.signed_url ? (
            previewReport.mime_type === "application/pdf" ? (
              <iframe
                src={previewReport.signed_url}
                className="h-[60vh] w-full rounded-md border border-border"
                title={previewReport.title}
              />
            ) : (
              <div className="max-h-[65vh] overflow-auto rounded-md border border-border bg-muted/30 p-2">
                <img
                  src={previewReport.signed_url}
                  alt={previewReport.title}
                  className="mx-auto max-h-[62vh] w-auto object-contain rounded"
                />
              </div>
            )
          ) : (
            <p className="py-12 text-center text-xs text-muted-foreground">
              Unable to load report preview.
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewReport(null)}>
              Close
            </Button>
            {previewReport && (
              <Button asChild>
                <Link href={`/print/report/${previewReport.id}`}>
                  <Printer className="h-4 w-4" />
                  Print This Report
                </Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Repeat Visit Dialog */}
      <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
        <DialogContent onClose={() => setVisitDialogOpen(false)}>
          <DialogHeader>
            <DialogTitle>New Consultation Visit</DialogTitle>
            <DialogDescription>
              Keep permanent Ref No #{patient.ref_no} and generate a new OP Fee Bill.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRepeatVisit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rv-doc">Consultant Doctor</Label>
              <Select
                id="rv-doc"
                value={visitDoctorId}
                onChange={(e) => setVisitDoctorId(e.target.value)}
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {formatINR(d.consultation_fee)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rv-comp">Chief Complaint (optional)</Label>
              <Textarea
                id="rv-comp"
                value={visitComplaint}
                onChange={(e) => setVisitComplaint(e.target.value)}
                placeholder="Reason for revisit"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Payment Status</Label>
                <Select
                  value={visitPayStatus}
                  onChange={(e) => setVisitPayStatus(e.target.value as "paid" | "pending")}
                >
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select
                  value={visitPayMethod}
                  disabled={visitPayStatus === "pending"}
                  onChange={(e) => setVisitPayMethod(e.target.value as "cash" | "upi" | "card")}
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVisitDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingVisit}>
                {creatingVisit && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Visit &amp; Bill
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add IP Admission Dialog */}
      <Dialog open={ipDialogOpen} onOpenChange={setIpDialogOpen}>
        <DialogContent onClose={() => setIpDialogOpen(false)}>
          <DialogHeader>
            <DialogTitle>Record IP Admission</DialogTitle>
            <DialogDescription>
              Link an inpatient ward/bed admission to #{patient.ref_no}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveIpAdmission} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ip-ward">Ward / Room *</Label>
                <Input
                  id="ip-ward"
                  value={ipWard}
                  onChange={(e) => setIpWard(e.target.value)}
                  placeholder="e.g. General Ward / Room 204"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ip-bed">Bed No</Label>
                <Input
                  id="ip-bed"
                  value={ipBed}
                  onChange={(e) => setIpBed(e.target.value)}
                  placeholder="e.g. B-2"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ip-doc">Attending Doctor</Label>
              <Select
                id="ip-doc"
                value={ipDoctorId}
                onChange={(e) => setIpDoctorId(e.target.value)}
              >
                <option value="">Select doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ip-diag">Diagnosis / Notes</Label>
              <Textarea
                id="ip-diag"
                value={ipDiagnosis}
                onChange={(e) => setIpDiagnosis(e.target.value)}
                placeholder="Reason for admission"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIpDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingIp}>
                {savingIp && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Admission
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
