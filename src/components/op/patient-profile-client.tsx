"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Download,
  Eye,
  FileDown,
  FileText,
  FlaskConical,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
  Pill,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Stethoscope,
  Trash2,
  X,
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
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { calcBmi } from "@/lib/constants";
import {
  cn,
  formatDate,
  formatDateTime,
  formatINR,
  GENDER_LABELS,
} from "@/lib/utils";
import {
  parseStructuredLabResults,
  type Bed,
  type Bill,
  type BillItem,
  type Doctor,
  type HospitalSettings,
  type IpAdmission,
  type LabOrderItem,
  type LabPackage,
  type LabReport,
  type LabTest,
  type Patient,
  type PatientAllergy,
  type PatientVitals,
  type Visit,
  type Ward,
} from "@/types/hospital";

export type WardWithBeds = Ward & { beds: Bed[] };

export type PatientVisitRow = Visit & { doctors: Doctor | null };
export type PatientBillRow = Bill & { bill_items: BillItem[] };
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
export type PatientReportWithUrl = LabReport & { signed_url: string | null };
export type LabPackageWithTests = LabPackage & {
  lab_package_items: { lab_tests: LabTest | null }[];
};

export function PatientProfileClient({
  patient,
  settings,
  doctors,
  visits,
  bills,
  labOrders,
  labPackages,
  reports: initialReports,
  pharmacySales,
  ipAdmissions,
  vitals,
  allergies,
  wards = [],
}: {
  patient: Patient;
  settings: HospitalSettings;
  doctors: Doctor[];
  visits: PatientVisitRow[];
  bills: PatientBillRow[];
  labOrders: PatientLabOrderRow[];
  labPackages: LabPackageWithTests[];
  reports: PatientReportWithUrl[];
  pharmacySales: PatientPharmacySaleRow[];
  ipAdmissions: (IpAdmission & { doctors: Pick<Doctor, "name"> | null })[];
  vitals: PatientVitals[];
  allergies: PatientAllergy[];
  wards?: WardWithBeds[];
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [activeTab, setActiveTab] = React.useState("lab-tests");
  const reports = initialReports;

  const latestVisit = visits[0] ?? null;
  const headerDoctor = latestVisit?.doctors ?? doctors[0] ?? null;

  // Test shortcut search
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

  // Dialogs
  const [previewReport, setPreviewReport] = React.useState<PatientReportWithUrl | null>(null);
  const [visitDialogOpen, setVisitDialogOpen] = React.useState(false);
  const [visitDoctorId, setVisitDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [visitComplaint, setVisitComplaint] = React.useState("");
  const [visitPayStatus, setVisitPayStatus] = React.useState<"paid" | "pending">("paid");
  const [visitPayMethod, setVisitPayMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [creatingVisit, setCreatingVisit] = React.useState(false);

  // Optional initial vitals when creating a repeat visit
  const [rvSys, setRvSys] = React.useState("");
  const [rvDia, setRvDia] = React.useState("");
  const [rvPulse, setRvPulse] = React.useState("");
  const [rvTemp, setRvTemp] = React.useState("");
  const [rvSpo2, setRvSpo2] = React.useState("");
  const [rvWeight, setRvWeight] = React.useState("");

  // Edit Patient Personal Info Modal
  const [editPatientOpen, setEditPatientOpen] = React.useState(false);
  const [epName, setEpName] = React.useState(patient.name);
  const [epAge, setEpAge] = React.useState(String(patient.age));
  const [epGender, setEpGender] = React.useState(patient.gender);
  const [epPhone, setEpPhone] = React.useState(patient.phone);
  const [epAddress, setEpAddress] = React.useState(patient.address ?? "");
  const [savingPatient, setSavingPatient] = React.useState(false);

  const openEditPatient = () => {
    setEpName(patient.name);
    setEpAge(String(patient.age));
    setEpGender(patient.gender);
    setEpPhone(patient.phone);
    setEpAddress(patient.address ?? "");
    setEditPatientOpen(true);
  };

  const handleSavePatientInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const ageNum = Number(epAge);
    if (!epName.trim() || !epPhone.trim() || !Number.isFinite(ageNum) || ageNum < 0) {
      toast.error("Please enter valid name, age, and phone number");
      return;
    }
    setSavingPatient(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("patients")
        .update({
          name: epName.trim(),
          age: ageNum,
          gender: epGender,
          phone: epPhone.trim(),
          address: epAddress.trim() || null,
        })
        .eq("id", patient.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Patient details updated");
      setEditPatientOpen(false);
      router.refresh();
    } finally {
      setSavingPatient(false);
    }
  };

  // Edit Visit / Reassign Doctor Modal
  const [editVisitTarget, setEditVisitTarget] = React.useState<PatientVisitRow | null>(null);
  const [evDoctorId, setEvDoctorId] = React.useState("");
  const [evComplaint, setEvComplaint] = React.useState("");
  const [evStatus, setEvStatus] = React.useState("registered");
  const [evReason, setEvReason] = React.useState("");
  const [savingEditVisit, setSavingEditVisit] = React.useState(false);
  const [busyVisitId, setBusyVisitId] = React.useState<string | null>(null);

  const openEditVisitDialog = (v: PatientVisitRow) => {
    setEditVisitTarget(v);
    setEvDoctorId(v.doctor_id);
    setEvComplaint(v.chief_complaint ?? "");
    setEvStatus(v.status);
    setEvReason("");
  };

  const handleSaveEditVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVisitTarget) return;
    setSavingEditVisit(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("op_update_visit_details", {
        p_visit_id: editVisitTarget.id,
        p_doctor_id: evDoctorId || undefined,
        p_chief_complaint: evComplaint,
        p_status: evStatus,
        p_reason: evReason.trim() || "Updated from Patient Profile",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      const res = data as { doctor_changed?: boolean; new_doctor_name?: string; fee_difference?: number } | null;
      if (res?.doctor_changed) {
        const diffMsg =
          res.fee_difference && res.fee_difference !== 0
            ? ` (OP bill adjusted by ${res.fee_difference > 0 ? "+" : ""}${formatINR(res.fee_difference)})`
            : "";
        toast.success(`Reassigned to ${res.new_doctor_name ?? "selected doctor"}${diffMsg}`);
      } else {
        toast.success("Visit updated");
      }
      setEditVisitTarget(null);
      router.refresh();
    } finally {
      setSavingEditVisit(false);
    }
  };

  const handleQuickVisitStatus = async (visitId: string, nextStatus: string, prevStatus?: string) => {
    setBusyVisitId(visitId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("op_update_visit_details", {
        p_visit_id: visitId,
        p_status: nextStatus,
        p_reason: prevStatus
          ? `Changed status ${prevStatus} -> ${nextStatus} from Patient Profile`
          : "Updated from Patient Profile",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(
        `Visit marked ${nextStatus.replace("_", " ")}`,
        prevStatus
          ? {
              action: {
                label: "Undo",
                onClick: () => {
                  void handleQuickVisitStatus(visitId, prevStatus);
                },
              },
            }
          : undefined
      );
      router.refresh();
    } finally {
      setBusyVisitId(null);
    }
  };

  // IP dialog (strict Ward + Bed selection dropdowns, zero free typing)
  const firstWardWithBeds = wards.find((w) => w.beds.some((b) => b.status === "available")) ?? wards[0] ?? null;
  const [ipDialogOpen, setIpDialogOpen] = React.useState(false);
  const [ipWardId, setIpWardId] = React.useState(firstWardWithBeds?.id ?? "");
  const selectedWardObj = wards.find((w) => w.id === ipWardId) ?? null;
  const availableBedsInWard = (selectedWardObj?.beds ?? []).filter((b) => b.status === "available");
  const [ipBedId, setIpBedId] = React.useState(availableBedsInWard[0]?.id ?? "");
  const [ipDiagnosis, setIpDiagnosis] = React.useState("");
  const [ipDoctorId, setIpDoctorId] = React.useState(headerDoctor?.id ?? "");
  const [savingIp, setSavingIp] = React.useState(false);

  // Vitals dialog
  const [vitalsOpen, setVitalsOpen] = React.useState(false);
  const [vSys, setVSys] = React.useState("");
  const [vDia, setVDia] = React.useState("");
  const [vPulse, setVPulse] = React.useState("");
  const [vTemp, setVTemp] = React.useState("");
  const [vSpo2, setVSpo2] = React.useState("");
  const [vWeight, setVWeight] = React.useState("");
  const [vHeight, setVHeight] = React.useState("");
  const [vSugar, setVSugar] = React.useState("");
  const [vNotes, setVNotes] = React.useState("");
  const [savingVitals, setSavingVitals] = React.useState(false);

  // Allergy dialog
  const [allergyOpen, setAllergyOpen] = React.useState(false);
  const [algName, setAlgName] = React.useState("");
  const [algType, setAlgType] = React.useState<"drug" | "food" | "environmental" | "other">("drug");
  const [algSev, setAlgSev] = React.useState<"mild" | "moderate" | "severe">("moderate");
  const [algReaction, setAlgReaction] = React.useState("");
  const [savingAlg, setSavingAlg] = React.useState(false);

  const searchBoxRef = React.useRef<HTMLDivElement>(null);
  const testInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`patient-${patient.id}-live`)
      .on("postgres_changes", { event: "*", schema: "public", table: "lab_reports", filter: `patient_id=eq.${patient.id}` }, () => {
        toast.success("New lab report received — ready to print");
        router.refresh();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "lab_orders", filter: `patient_id=eq.${patient.id}` }, () => router.refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [patient.id, router]);

  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setTestDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  React.useEffect(() => {
    const q = testQuery.trim();
    const timer = setTimeout(async () => {
      setTestLoading(true);
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("search_lab_tests", { p_query: q });
        const selectedSet = new Set(selectedTests.map((t) => t.id));
        setTestResults(((data ?? []) as LabTest[]).filter((t) => !selectedSet.has(t.id)));
        setTestActiveIdx(0);
      } finally {
        setTestLoading(false);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [testQuery, selectedTests]);

  const addTest = (test: LabTest) => {
    setSelectedTests((prev) => (prev.some((t) => t.id === test.id) ? prev : [...prev, test]));
    setTestQuery("");
    setTestActiveIdx(0);
    testInputRef.current?.focus();
  };

  const applyPackage = (pkg: LabPackageWithTests) => {
    const pkgTests = pkg.lab_package_items
      .map((i) => i.lab_tests)
      .filter((t): t is LabTest => Boolean(t));
    setSelectedTests((prev) => {
      const existing = new Set(prev.map((x) => x.id));
      return [...prev, ...pkgTests.filter((t) => !existing.has(t.id))];
    });
    toast.success(`Added ${pkg.name} (${pkgTests.length} tests)`);
  };

  const removeTest = (id: string) => setSelectedTests((prev) => prev.filter((t) => t.id !== id));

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
      if (error) { toast.error(error.message); return; }
      const payload = data as unknown as { order: { id: string }; bill: { id: string; bill_number: string } };
      setLastCreatedLab({ billId: payload.bill.id, orderId: payload.order.id, sent: sendNow });
      setSelectedTests([]);
      setDiscount("0");
      setClinicalNotes("");
      toast.success(sendNow ? `Lab Bill ${payload.bill.bill_number} created & sent to Lab` : `Lab Bill ${payload.bill.bill_number} ready to print`);
      router.refresh();
    } finally {
      setCreatingLab(false);
    }
  };

  const handleSendOrder = async (orderId: string) => {
    setSendingOrderId(orderId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("send_lab_order", { p_lab_order_id: orderId });
      if (error) { toast.error(error.message); return; }
      toast.success("Order sent to Laboratory queue");
      if (lastCreatedLab?.orderId === orderId) setLastCreatedLab({ ...lastCreatedLab, sent: true });
      router.refresh();
    } finally {
      setSendingOrderId(null);
    }
  };

  const handleMarkBillPaid = async (billId: string, method: "cash" | "upi" | "card") => {
    setPayingBillId(billId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_bill_paid", { p_bill_id: billId, p_payment_method: method });
      if (error) { toast.error(error.message); return; }
      toast.success(`Marked paid (${method.toUpperCase()})`);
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
      if (error) { toast.error(error.message); return; }
      const res = data as unknown as { bill: { bill_number: string }; visit: { id: string; token_no: number } };
      if (res?.visit?.id && (rvSys || rvDia || rvPulse || rvTemp || rvSpo2 || rvWeight)) {
        await supabase.from("patient_vitals").insert({
          patient_id: patient.id,
          visit_id: res.visit.id,
          bp_systolic: rvSys ? Number(rvSys) : null,
          bp_diastolic: rvDia ? Number(rvDia) : null,
          pulse: rvPulse ? Number(rvPulse) : null,
          temperature: rvTemp ? Number(rvTemp) : null,
          spo2: rvSpo2 ? Number(rvSpo2) : null,
          weight_kg: rvWeight ? Number(rvWeight) : null,
        });
      }
      toast.success(`New visit created — MR No #MR-${res.visit.token_no} · Bill ${res.bill.bill_number}`);
      setVisitDialogOpen(false);
      setVisitComplaint("");
      setRvSys("");
      setRvDia("");
      setRvPulse("");
      setRvTemp("");
      setRvSpo2("");
      setRvWeight("");
      router.refresh();
    } finally {
      setCreatingVisit(false);
    }
  };

  const handleWardSelect = (nextWardId: string) => {
    setIpWardId(nextWardId);
    const w = wards.find((x) => x.id === nextWardId);
    const firstAvail = (w?.beds ?? []).find((b) => b.status === "available");
    setIpBedId(firstAvail?.id ?? "");
  };

  const handleSaveIpAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ipWardId || !ipBedId) {
      toast.error("Select a ward and an available bed");
      return;
    }
    setSavingIp(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("admit_patient_to_bed", {
        p_patient_id: patient.id,
        p_bed_id: ipBedId,
        p_doctor_id: ipDoctorId || undefined,
        p_diagnosis: ipDiagnosis.trim() || "Inpatient observation",
        p_notes: "",
      });
      if (error) { toast.error(error.message); return; }
      toast.success("Patient admitted to selected ward & bed");
      setIpDialogOpen(false);
      setIpDiagnosis("");
      router.refresh();
    } finally {
      setSavingIp(false);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVitals(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("patient_vitals").insert({
        patient_id: patient.id,
        visit_id: latestVisit?.id ?? null,
        bp_systolic: vSys ? Number(vSys) : null,
        bp_diastolic: vDia ? Number(vDia) : null,
        pulse: vPulse ? Number(vPulse) : null,
        temperature: vTemp ? Number(vTemp) : null,
        spo2: vSpo2 ? Number(vSpo2) : null,
        weight_kg: vWeight ? Number(vWeight) : null,
        height_cm: vHeight ? Number(vHeight) : null,
        blood_sugar: vSugar ? Number(vSugar) : null,
        notes: vNotes.trim() || null,
      });
      if (error) { toast.error(error.message); return; }
      toast.success("Vitals saved");
      setVitalsOpen(false);
      setVSys(""); setVDia(""); setVPulse(""); setVTemp(""); setVSpo2(""); setVWeight(""); setVHeight(""); setVSugar(""); setVNotes("");
      router.refresh();
    } finally {
      setSavingVitals(false);
    }
  };

  const handleSaveAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!algName.trim()) return;
    setSavingAlg(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("patient_allergies").insert({
        patient_id: patient.id,
        allergen: algName.trim(),
        allergy_type: algType,
        severity: algSev,
        reaction: algReaction.trim(),
        is_active: true,
      });
      if (error) { toast.error(error.message); return; }
      toast.success("Allergy recorded — Pharmacy alerted");
      setAllergyOpen(false);
      setAlgName("");
      setAlgReaction("");
      router.refresh();
    } finally {
      setSavingAlg(false);
    }
  };

  const handleRemoveAllergy = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("patient_allergies").update({ is_active: false }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Allergy deactivated");
    router.refresh();
  };

  const activeAdmission = ipAdmissions.find((a) => a.status === "admitted") ?? null;
  const activeAllergies = allergies.filter((a) => a.is_active);
  const latestVitals = vitals[0] ?? null;

  return (
    <div className="space-y-5">
      {/* Allergy Safety Alert Banner */}
      {activeAllergies.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/35 bg-[#fdf0eb] dark:bg-[#31170e] px-4 py-2.5 text-xs text-[#9a2e06] dark:text-[#ffb496]">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-destructive shrink-0" />
            <span className="font-semibold">Allergies:</span>
            <div className="flex flex-wrap gap-1.5">
              {activeAllergies.map((a) => (
                <span key={a.id} className="inline-flex items-center gap-1 rounded bg-card/90 border border-destructive/25 px-2 py-0.5 font-medium">
                  {a.allergen} ({a.severity})
                  <button
                    type="button"
                    onClick={() => handleRemoveAllergy(a.id)}
                    className="opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label="Remove allergy"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
          <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => setAllergyOpen(true)}>
            <Plus className="h-3 w-3" /> Add Allergy
          </Button>
        </div>
      )}

      {/* EXACT VIDEO-SKETCHED OP LETTERHEAD & PATIENT HEADER STRIP */}
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border bg-card px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <img src="/brand/logo-mark.png" alt="Swetha Hospitals" className="mt-0.5 h-10 w-auto shrink-0 object-contain" />
            <div>
              <h2 className="text-base font-semibold tracking-tight text-brand-ink">{settings.hospital_name}</h2>
              <div className="mt-0.5 space-y-0.5 text-[11px] text-muted-foreground leading-snug">
                <p>{settings.address_line_1}</p>
                <p>{settings.address_line_2}</p>
                <p>{settings.address_line_3}</p>
              </div>
            </div>
          </div>
          {headerDoctor && (
            <div className="sm:text-right border-t border-border pt-3 sm:border-t-0 sm:pt-0">
              <p className="text-sm font-semibold text-brand-ink">{headerDoctor.name}</p>
              <p className="text-[11px] text-muted-foreground">{headerDoctor.qualifications || headerDoctor.specialization}</p>
              <p className="text-[11px] text-muted-foreground">{headerDoctor.specialization}</p>
              {headerDoctor.registration_no && (
                <p className="mt-1 inline-flex items-center rounded border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] font-medium text-foreground">
                  Reg No: {headerDoctor.registration_no}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Patient Strip: Ref No | Name | Ph. No | M/F | Age | Lab | Medic | IP Details */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 bg-muted/40 px-5 py-3.5 sm:grid-cols-4 lg:grid-cols-[auto_1.4fr_1fr_auto_auto_auto] lg:items-center">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Ref No</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <RefNoPill refNo={patient.ref_no} />
              {latestVisit?.token_no != null && (
                <Badge variant="orange" className="font-mono text-[10px]">MR-{latestVisit.token_no}</Badge>
              )}
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Name</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{patient.name}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Ph. No</p>
            <p className="mt-0.5 text-sm font-medium text-foreground tabular-nums">{patient.phone}</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">M / F</p>
            <p className="mt-0.5 text-sm font-medium text-foreground">{patient.gender} ({GENDER_LABELS[patient.gender] ?? patient.gender})</p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Age</p>
            <p className="mt-0.5 text-sm font-medium text-foreground tabular-nums">{patient.age}</p>
          </div>

          <div className="col-span-2 sm:col-span-4 lg:col-span-1 flex flex-wrap items-center gap-1.5 lg:justify-end pt-1 lg:pt-0">
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                activeTab === "reports" ? "border-brand-teal bg-brand-teal text-white" : "border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Lab
              <span className={cn("rounded px-1 text-[10px] tabular-nums", activeTab === "reports" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>{reports.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("medic")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                activeTab === "medic" ? "border-brand-teal bg-brand-teal text-white" : "border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              <Pill className="h-3.5 w-3.5" />
              Medic
              <span className={cn("rounded px-1 text-[10px] tabular-nums", activeTab === "medic" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>{pharmacySales.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ip")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer",
                activeTab === "ip"
                  ? "border-brand-teal bg-brand-teal text-white"
                  : activeAdmission
                    ? "border-brand-orange/40 bg-brand-orange-soft text-[#b53a07]"
                    : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              <BedDouble className="h-3.5 w-3.5" />
              IP: {ipAdmissions.length > 0 ? (activeAdmission ? "Admitted" : `${ipAdmissions.length}`) : "No details"}
            </button>
          </div>
        </div>

        {/* Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {latestVisit && (
              <>
                <span>Latest visit: {formatDate(latestVisit.visit_date)}</span>
                <VisitStatusBadge status={latestVisit.status} />
              </>
            )}
            {latestVitals && (
              <span className="hidden md:inline text-[11px] font-mono text-brand-graphite">
                · BP {latestVitals.bp_systolic ?? "—"}/{latestVitals.bp_diastolic ?? "—"} · SpO2 {latestVitals.spo2 ?? "—"}%
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {patient.phone && (
              <>
                <Button asChild size="sm" variant="outline">
                  <a href={`tel:${patient.phone}`}>
                    <Phone className="h-3.5 w-3.5 text-brand-teal" /> Call
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <a
                    href={`https://wa.me/${patient.phone.replace(/\D/g, "").length === 10 ? "91" + patient.phone.replace(/\D/g, "") : patient.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello ${patient.name}, greetings from ${settings.hospital_name} (Ref #${patient.ref_no}).`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-brand-orange" /> WhatsApp
                  </a>
                </Button>
              </>
            )}
            <Button asChild size="sm" variant="orange">
              <Link href={`/print/patient/${patient.ref_no}`}>
                <FileDown className="h-3.5 w-3.5" /> Full Case PDF
              </Link>
            </Button>
            <Button size="sm" variant="outline" onClick={openEditPatient}>
              <Pencil className="h-3.5 w-3.5 text-brand-teal" /> Edit Patient
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAllergyOpen(true)}>
              <ShieldAlert className="h-3.5 w-3.5 text-brand-orange" /> + Allergy
            </Button>
            <Button size="sm" variant="outline" onClick={() => setVitalsOpen(true)}>
              <Activity className="h-3.5 w-3.5 text-brand-teal" /> + Vitals
            </Button>
            {latestVisit && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/print/op-sheet/${latestVisit.id}`}>
                  <FileText className="h-3.5 w-3.5" /> OP Sheet
                </Link>
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setVisitDialogOpen(true)}>
              <Stethoscope className="h-3.5 w-3.5" /> New Visit
            </Button>
          </div>
        </div>
      </Card>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="lab-tests"><Plus className="h-3.5 w-3.5" /> {t(lang, "add_lab_tests")}</TabsTrigger>
          <TabsTrigger value="visits"><Stethoscope className="h-3.5 w-3.5" /> Visits &amp; Doctor ({visits.length})</TabsTrigger>
          <TabsTrigger value="reports"><FlaskConical className="h-3.5 w-3.5" /> {t(lang, "lab_reports")} ({reports.length})</TabsTrigger>
          <TabsTrigger value="vitals"><Activity className="h-3.5 w-3.5" /> {t(lang, "vitals")} ({vitals.length})</TabsTrigger>
          <TabsTrigger value="medic"><Pill className="h-3.5 w-3.5" /> {t(lang, "medicines")} ({pharmacySales.length})</TabsTrigger>
          <TabsTrigger value="receipts"><ReceiptText className="h-3.5 w-3.5" /> {t(lang, "bills")} ({bills.length})</TabsTrigger>
          <TabsTrigger value="ip"><BedDouble className="h-3.5 w-3.5" /> {t(lang, "ip_details")} ({ipAdmissions.length})</TabsTrigger>
        </TabsList>

        {/* LAB TESTS + 1-CLICK PACKAGES */}
        <TabsContent value="lab-tests" className="space-y-5">
          {lastCreatedLab && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-teal/25 bg-brand-teal-soft px-4 py-3">
              <div className="flex items-center gap-2.5 text-sm text-brand-teal font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{lastCreatedLab.sent ? "Lab bill created and sent to Laboratory queue." : "Lab bill created. Print and click Send to Lab after payment."}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="outline"><Link href={`/print/bill/${lastCreatedLab.billId}`}><Printer className="h-3.5 w-3.5" /> Print Lab Bill</Link></Button>
                {!lastCreatedLab.sent && (
                  <Button size="sm" variant="orange" disabled={sendingOrderId === lastCreatedLab.orderId} onClick={() => handleSendOrder(lastCreatedLab.orderId)}>
                    <Send className="h-3.5 w-3.5" /> Send to Lab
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
                  Type a shortcut code like <span className="font-mono font-semibold text-foreground">CUE</span> or tap a quick diagnostic panel below.
                </p>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {labPackages.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground mr-1">Panels:</span>
                    {labPackages.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => applyPackage(pkg)}
                        className="inline-flex items-center gap-1 rounded-md border border-brand-teal/25 bg-brand-teal-soft/60 px-2.5 py-1 text-[11px] font-medium text-brand-teal hover:bg-brand-teal-soft cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        {pkg.name}
                      </button>
                    ))}
                  </div>
                )}

                <div ref={searchBoxRef} className="relative">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      ref={testInputRef}
                      value={testQuery}
                      onFocus={() => setTestDropdownOpen(true)}
                      onChange={(e) => { setTestQuery(e.target.value); setTestDropdownOpen(true); }}
                      onKeyDown={(e) => {
                        if (!testDropdownOpen || testResults.length === 0) return;
                        if (e.key === "ArrowDown") { e.preventDefault(); setTestActiveIdx((i) => (i + 1) % testResults.length); }
                        else if (e.key === "ArrowUp") { e.preventDefault(); setTestActiveIdx((i) => (i - 1 + testResults.length) % testResults.length); }
                        else if (e.key === "Enter") { e.preventDefault(); const c = testResults[testActiveIdx] ?? testResults[0]; if (c) addTest(c); }
                        else if (e.key === "Escape") setTestDropdownOpen(false);
                      }}
                      placeholder="Type shortcut or test name (e.g. CUE, CBC, RBS, LFT)..."
                      className="h-10 pl-9 pr-9"
                    />
                    {testLoading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
                  </div>

                  {testDropdownOpen && testResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-72 overflow-y-auto rounded-lg border border-border bg-card shadow-md">
                      <ul className="divide-y divide-border/70">
                        {testResults.map((t, idx) => (
                          <li key={t.id}>
                            <button
                              type="button"
                              onMouseEnter={() => setTestActiveIdx(idx)}
                              onClick={() => addTest(t)}
                              className={cn("flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left cursor-pointer", idx === testActiveIdx ? "bg-brand-teal-soft" : "hover:bg-muted/50")}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Badge variant="outline" className="font-mono font-semibold shrink-0">{t.short_code}</Badge>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-foreground">{t.full_name}</p>
                                  <p className="text-[11px] text-muted-foreground">{t.category} · {t.sample_type}</p>
                                </div>
                              </div>
                              <span className="shrink-0 text-sm font-semibold text-brand-teal tabular-nums">{formatINR(t.price)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {selectedTests.length === 0 ? (
                  <EmptyState icon={FlaskConical} title="No tests added yet" description="Search a shortcut code or click a diagnostic panel above." />
                ) : (
                  <div className="rounded-lg border border-border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Code</TableHead>
                          <TableHead>Test Name</TableHead>
                          <TableHead className="text-right">Price</TableHead>
                          <TableHead className="w-10" />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedTests.map((t) => (
                          <TableRow key={t.id}>
                            <TableCell><span className="font-mono text-xs font-semibold">{t.short_code}</span></TableCell>
                            <TableCell><p className="text-sm font-medium">{t.full_name}</p><p className="text-[11px] text-muted-foreground">{t.category}</p></TableCell>
                            <TableCell className="text-right font-semibold tabular-nums">{formatINR(t.price)}</TableCell>
                            <TableCell className="text-right">
                              <button type="button" onClick={() => removeTest(t.id)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="lab-notes">Clinical Notes for Lab</Label>
                  <Input id="lab-notes" value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} placeholder="e.g. Fasting sample, urgent fever panel" />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:sticky lg:top-[76px]">
              <div className="border-b border-border bg-muted/40 px-5 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold">Lab Test Bill</span>
                <span className="text-[11px] text-muted-foreground">Bill 2 of 3</span>
              </div>
              <CardContent className="p-5 space-y-4">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">Selected Tests</span><span className="font-medium tabular-nums">{selectedTests.length}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-medium tabular-nums">{formatINR(subtotal)}</span></div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="lab-disc" className="text-muted-foreground font-normal">Discount (₹)</Label>
                    <Input id="lab-disc" type="number" min={0} max={subtotal} value={discount} onChange={(e) => setDiscount(e.target.value)} className="h-8 w-24 text-right tabular-nums" />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-md bg-brand-teal-soft px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-brand-teal">Total Amount</span>
                  <span className="text-lg font-semibold text-brand-teal tabular-nums">{formatINR(grandTotal)}</span>
                </div>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["paid", "pending"] as const).map((s) => (
                      <button key={s} type="button" onClick={() => setPaymentStatus(s)} className={cn("h-10 sm:h-8 rounded-md border text-xs font-medium capitalize cursor-pointer", paymentStatus === s ? s === "paid" ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]" : "border-brand-orange bg-brand-orange-soft text-[#b53a07] dark:text-[#ff9e74]" : "border-input bg-card text-muted-foreground hover:bg-muted")}>{s}</button>
                    ))}
                  </div>
                  {paymentStatus === "paid" && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["cash", "upi", "card"] as const).map((m) => (
                        <button key={m} type="button" onClick={() => setPaymentMethod(m)} className={cn("h-10 sm:h-8 rounded-md border text-xs font-medium uppercase cursor-pointer", paymentMethod === m ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]" : "border-input bg-card text-muted-foreground hover:bg-muted")}>{m}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="space-y-2 pt-1">
                  <Button type="button" size="lg" className="w-full" disabled={creatingLab || selectedTests.length === 0} onClick={() => handleCreateLabOrder(true)}>
                    {creatingLab ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Bill &amp; Send to Lab
                  </Button>
                  <Button type="button" variant="outline" className="w-full" disabled={creatingLab || selectedTests.length === 0} onClick={() => handleCreateLabOrder(false)}>
                    <Printer className="h-4 w-4" /> Save Draft &amp; Print First
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {labOrders.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader className="pb-3 border-b border-border"><CardTitle>Lab Order History</CardTitle></CardHeader>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Order</TableHead><TableHead>Tests</TableHead><TableHead>Status</TableHead><TableHead>Payment</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {labOrders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell><p className="font-mono text-xs font-semibold">{o.order_number}</p><p className="text-[11px] text-muted-foreground">{formatDateTime(o.created_at)}</p></TableCell>
                      <TableCell><div className="flex flex-wrap gap-1">{o.lab_order_items.map((it) => <Badge key={it.id} variant="outline" className="font-mono">{it.test_code_snapshot}</Badge>)}</div></TableCell>
                      <TableCell><LabStatusBadge status={o.status} /></TableCell>
                      <TableCell><PaymentStatusBadge status={o.payment_status} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {o.bill_id && <Button asChild variant="outline" size="sm"><Link href={`/print/bill/${o.bill_id}`}><Printer className="h-3.5 w-3.5" /> Bill</Link></Button>}
                          {o.status === "draft" && (
                            <Button size="sm" variant="orange" disabled={sendingOrderId === o.id} onClick={() => handleSendOrder(o.id)}>
                              {sendingOrderId === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Send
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

        {/* LAB REPORTS (SINGLE REPORT PRINT + CRITICAL FLAG) */}
        <TabsContent value="reports" className="space-y-3">
          {reports.length === 0 ? (
            <EmptyState icon={FlaskConical} title="No lab reports uploaded yet" description="Uploaded photos from Lab appear here automatically for individual printing." />
          ) : (
            reports.map((r, index) => {
              const mime = r.mime_type ?? "";
              const fname = r.file_name ?? "";
              const isPdf = mime === "application/pdf" || /\.pdf$/i.test(fname);
              const parsedRows = parseStructuredLabResults(r.structured_results);

              return (
              <Card key={r.id} className={r.is_critical ? "border-brand-orange/50" : ""}>
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
                      {parsedRows.length > 0 ? (
                        <div className="flex flex-col items-center text-brand-teal">
                          <FileText className="h-5 w-5" />
                          <span className="text-[9px] font-bold">{parsedRows.length} vals</span>
                        </div>
                      ) : r.signed_url && mime.startsWith("image/") ? (
                        <img src={r.signed_url} alt={r.title} className="h-full w-full object-cover" />
                      ) : isPdf ? (
                        <div className="flex flex-col items-center text-brand-orange">
                          <FileText className="h-5 w-5" />
                          <span className="text-[9px] font-bold">PDF</span>
                        </div>
                      ) : <FileText className="h-6 w-6 text-muted-foreground" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="tabular-nums">Report #{reports.length - index}</Badge>
                        {r.is_critical && (
                          <Badge variant="orange" className="gap-1">
                            <AlertTriangle className="h-3 w-3" /> Critical Value
                          </Badge>
                        )}
                        <p className="truncate text-sm font-semibold text-foreground">{r.title}</p>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        Received {formatDateTime(r.report_date)}{fname ? ` · ${fname}` : " · Scanned Diagnostic Sheet"}
                      </p>
                      {parsedRows.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {parsedRows.slice(0, 4).map((row, idx) => (
                            <span
                              key={idx}
                              className={cn(
                                "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-mono",
                                row.flag === "critical"
                                  ? "border-destructive/40 bg-destructive/10 text-destructive font-semibold"
                                  : row.flag !== "normal"
                                    ? "border-brand-orange/40 bg-brand-orange-soft text-[#b53a07] font-semibold"
                                    : "border-border bg-muted/40 text-foreground"
                              )}
                            >
                              {row.parameter}: {row.value}
                              {row.unit ? ` ${row.unit}` : ""}
                            </span>
                          ))}
                          {parsedRows.length > 4 && (
                            <span className="text-[11px] text-muted-foreground">
                              +{parsedRows.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                      {r.clinical_summary && (
                        <p className="mt-1 text-xs text-brand-teal font-medium">{r.clinical_summary}</p>
                      )}
                      {r.notes && <p className="mt-1 text-xs text-brand-graphite">Note: {r.notes}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setPreviewReport(r)}><Eye className="h-3.5 w-3.5" /> View</Button>
                    {r.signed_url && fname && (
                      <Button asChild variant="outline" size="sm">
                        <a href={r.signed_url} download={fname}>
                          <Download className="h-3.5 w-3.5" /> File
                        </a>
                      </Button>
                    )}
                    <Button asChild size="sm"><Link href={`/print/report/${r.id}`}><Printer className="h-3.5 w-3.5" /> Full Report Sheet</Link></Button>
                  </div>
                </div>
              </Card>
              );
            })
          )}
        </TabsContent>

        {/* VITALS & ALLERGIES HISTORY */}
        <TabsContent value="vitals" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2.5">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldAlert className="h-4 w-4 text-brand-orange" />
                Patient Allergies ({activeAllergies.length})
              </CardTitle>
              <Button size="sm" variant="outline" onClick={() => setAllergyOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Flag Allergy
              </Button>
            </CardHeader>
            <CardContent>
              {activeAllergies.length === 0 ? (
                <p className="text-xs text-muted-foreground">No active allergies recorded for this patient.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {activeAllergies.map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-foreground">{a.allergen}</span>
                      <Badge variant={a.severity === "severe" ? "destructive" : "orange"} className="text-[10px] capitalize">
                        {a.severity} · {a.allergy_type}
                      </Badge>
                      {a.reaction && <span className="text-muted-foreground">({a.reaction})</span>}
                      <button
                        type="button"
                        onClick={() => handleRemoveAllergy(a.id)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                        aria-label="Remove allergy"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button size="sm" onClick={() => setVitalsOpen(true)}><Plus className="h-3.5 w-3.5" /> Record Vitals</Button>
          </div>
          <Card className="overflow-hidden">
            {vitals.length === 0 ? (
              <div className="p-6"><EmptyState icon={Activity} title="No vitals recorded yet" description="Record BP, Pulse, Temp, SpO2, Height, Weight & Blood Sugar." /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recorded</TableHead>
                    <TableHead>BP</TableHead>
                    <TableHead>Pulse</TableHead>
                    <TableHead>Temp</TableHead>
                    <TableHead>SpO2</TableHead>
                    <TableHead>Wt / Ht / BMI</TableHead>
                    <TableHead>Sugar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vitals.map((v) => {
                    const bmi = calcBmi(v.weight_kg, v.height_cm);
                    return (
                      <TableRow key={v.id}>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(v.recorded_at)}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{v.bp_systolic ?? "—"}/{v.bp_diastolic ?? "—"}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.pulse ?? "—"} /m</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.temperature ?? "—"} °F</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.spo2 ?? "—"}%</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.weight_kg ?? "—"}kg / {v.height_cm ?? "—"}cm {bmi ? `(BMI ${bmi})` : ""}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.blood_sugar ?? "—"} mg/dL</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        {/* MEDICINES */}
        <TabsContent value="medic" className="space-y-4">
          {pharmacySales.length === 0 ? (
            <EmptyState icon={Pill} title="No pharmacy bills yet" description="Medicines dispensed at Pharmacy using this Ref No appear here." />
          ) : (
            pharmacySales.map((s) => (
              <Card key={s.id} className="overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border bg-muted/30">
                  <div>
                    <CardTitle className="font-mono text-xs">{s.sale_number}</CardTitle>
                    <p className="text-[11px] text-muted-foreground">{formatDateTime(s.created_at)}{s.prescribing_doctor ? ` · ${s.prescribing_doctor}` : ""}</p>
                  </div>
                  {s.bill_id && <Button asChild variant="outline" size="sm"><Link href={`/print/bill/${s.bill_id}`}><Printer className="h-3.5 w-3.5" /> Print Bill</Link></Button>}
                </CardHeader>
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Medicine</TableHead><TableHead>Form</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">MRP</TableHead><TableHead className="text-right">Amount</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {s.pharmacy_sale_items.map((it) => (
                      <TableRow key={it.id}>
                        <TableCell className="font-medium text-sm">{it.medicine_name_snapshot} <span className="text-xs font-normal text-muted-foreground">{it.strength_snapshot}</span></TableCell>
                        <TableCell><Badge variant="outline">{it.form_snapshot}</Badge></TableCell>
                        <TableCell className="text-right tabular-nums">{it.quantity}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatINR(it.unit_price_snapshot)}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{formatINR(it.line_total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            ))
          )}
        </TabsContent>

        {/* BILLS */}
        <TabsContent value="receipts">
          <Card className="overflow-hidden">
            {bills.length === 0 ? <div className="p-6"><EmptyState icon={ReceiptText} title="No bills yet" /></div> : (
              <>
                <ul className="divide-y divide-border sm:hidden">
                  {bills.map((b) => (
                    <li key={b.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link href={`/print/bill/${b.id}`} className="font-mono font-semibold text-brand-teal hover:underline">{b.bill_number}</Link>
                          <p className="text-[11px] text-muted-foreground tabular-nums">{formatDateTime(b.created_at)}</p>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">{formatINR(b.grand_total)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <BillTypeBadge type={b.bill_type} />
                        <PaymentStatusBadge status={b.payment_status} />
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {b.payment_status === "pending" && b.bill_type !== "pharmacy" && (
                          <>
                            <Button size="sm" variant="default" disabled={payingBillId === b.id} onClick={() => handleMarkBillPaid(b.id, "cash")}>Cash</Button>
                            <Button size="sm" variant="outline" disabled={payingBillId === b.id} onClick={() => handleMarkBillPaid(b.id, "upi")}>UPI</Button>
                            <Button size="sm" variant="outline" disabled={payingBillId === b.id} onClick={() => handleMarkBillPaid(b.id, "card")}>Card</Button>
                          </>
                        )}
                        <Button asChild variant="outline" size="sm"><Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link></Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Bill No</TableHead><TableHead>Type</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {bills.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell><Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">{b.bill_number}</Link><p className="text-[11px] text-muted-foreground truncate max-w-[200px]">{b.notes ?? "—"}</p></TableCell>
                      <TableCell><BillTypeBadge type={b.bill_type} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(b.created_at)}</TableCell>
                      <TableCell><PaymentStatusBadge status={b.payment_status} /></TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatINR(b.grand_total)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.payment_status === "pending" && b.bill_type !== "pharmacy" && (
                            <>
                              <Button size="sm" variant="default" disabled={payingBillId === b.id} onClick={() => handleMarkBillPaid(b.id, "cash")}>Cash</Button>
                              <Button size="sm" variant="outline" disabled={payingBillId === b.id} onClick={() => handleMarkBillPaid(b.id, "upi")}>UPI</Button>
                              <Button size="sm" variant="outline" disabled={payingBillId === b.id} onClick={() => handleMarkBillPaid(b.id, "card")}>Card</Button>
                            </>
                          )}
                          <Button asChild variant="outline" size="sm"><Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
                </div>
              </>
            )}
          </Card>
        </TabsContent>

        {/* VISITS & DOCTOR ASSIGNMENT */}
        <TabsContent value="visits" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Change assigned doctor (automatically adjusts OP bill &amp; MR number), edit complaint, or reopen a completed visit.
            </p>
            <Button size="sm" variant="secondary" onClick={() => setVisitDialogOpen(true)}>
              <Stethoscope className="h-3.5 w-3.5" /> New Visit
            </Button>
          </div>
          {visits.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No OP visits recorded"
              description="Create a visit to assign a consultant doctor and generate an OP sheet."
            />
          ) : (
            <div className="space-y-3">
              {visits.map((v) => (
                <Card key={v.id}>
                  <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {v.token_no != null && (
                          <span className="rounded bg-brand-orange-soft border border-brand-orange/30 px-2 py-0.5 font-mono text-xs font-bold text-[#b53a07]">
                            MR-{v.token_no}
                          </span>
                        )}
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {v.visit_number}
                        </span>
                        <VisitStatusBadge status={v.status} />
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatDateTime(v.created_at)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        {v.doctors?.name ?? "Unassigned Doctor"}
                        {v.doctors?.specialization ? ` · ${v.doctors.specialization}` : ""}
                        {v.doctors?.consultation_fee !== undefined ? ` · ${formatINR(v.doctors.consultation_fee)}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        C/O: {v.chief_complaint || "General consultation"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditVisitDialog(v)}
                      >
                        <Pencil className="h-3.5 w-3.5 text-brand-teal" />
                        Change Doctor / Edit
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/print/op-sheet/${v.id}`}>
                          <Printer className="h-3.5 w-3.5" />
                          OP Sheet
                        </Link>
                      </Button>
                      {v.status === "completed" || v.status === "cancelled" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyVisitId === v.id}
                          onClick={() => handleQuickVisitStatus(v.id, "registered", v.status)}
                        >
                          {busyVisitId === v.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5 text-brand-orange" />
                          )}
                          Reopen
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyVisitId === v.id}
                          onClick={() => handleQuickVisitStatus(v.id, "completed", v.status)}
                        >
                          {busyVisitId === v.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Done
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* IP DETAILS */}
        <TabsContent value="ip" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Inpatient admission records linked to #{patient.ref_no}.</p>
            <Button size="sm" variant="outline" onClick={() => setIpDialogOpen(true)}><Plus className="h-3.5 w-3.5" /> Add IP Admission</Button>
          </div>
          {ipAdmissions.length === 0 ? (
            <EmptyState icon={BedDouble} title="No details" description="This patient has no inpatient (IP) admission records." />
          ) : (
            ipAdmissions.map((adm) => (
              <Card key={adm.id}>
                <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={adm.status === "admitted" ? "orange" : "outline"}>{adm.status === "admitted" ? "Currently Admitted" : "Discharged"}</Badge>
                      <p className="text-sm font-semibold">{adm.ward_room} {adm.bed_no ? `· Bed ${adm.bed_no}` : ""}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{adm.doctors?.name ?? "—"} · {adm.diagnosis || "No diagnosis recorded"}</p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">Admitted: {formatDateTime(adm.admitted_at)}{adm.discharged_at ? ` · Discharged: ${formatDateTime(adm.discharged_at)}` : ""}</p>
                  </div>
                  <Button asChild size="sm" variant="outline"><Link href={`/print/discharge/${adm.id}`}><Printer className="h-3.5 w-3.5" /> Discharge Summary</Link></Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <Dialog open={Boolean(previewReport)} onOpenChange={(o) => !o && setPreviewReport(null)}>
        <DialogContent className="max-w-3xl" onClose={() => setPreviewReport(null)}>
          <DialogHeader>
            <DialogTitle>{previewReport?.title}</DialogTitle>
            <DialogDescription>#{patient.ref_no} · {patient.name} · {previewReport ? formatDateTime(previewReport.report_date) : ""}</DialogDescription>
          </DialogHeader>
          {(() => {
            if (!previewReport) return null;
            const parsedRows = parseStructuredLabResults(previewReport.structured_results);
            const fname = previewReport.file_name ?? "report";
            const mime = previewReport.mime_type ?? "";
            const isPdf = mime === "application/pdf" || /\.pdf$/i.test(fname);
            return (
              <div className="space-y-3 max-h-[65vh] overflow-auto">
                {parsedRows.length > 0 && (
                  <div className="overflow-hidden rounded-md border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Parameter</TableHead>
                          <TableHead className="text-right">Value</TableHead>
                          <TableHead>Unit</TableHead>
                          <TableHead>Reference Range</TableHead>
                          <TableHead>Flag</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parsedRows.map((row, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="text-xs font-medium">{row.parameter}</TableCell>
                            <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">{row.value}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.unit || "—"}</TableCell>
                            <TableCell className="text-xs font-mono text-muted-foreground">{row.reference_range || "—"}</TableCell>
                            <TableCell>
                              <Badge variant={row.flag === "normal" ? "default" : "orange"} className="text-[10px] uppercase">
                                {row.flag}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {previewReport.clinical_summary && (
                      <p className="border-t border-border bg-brand-teal-soft/40 px-3 py-2 text-xs text-brand-ink">
                        <strong className="text-brand-teal">Summary:</strong> {previewReport.clinical_summary}
                      </p>
                    )}
                  </div>
                )}
                {previewReport.signed_url ? (
                  isPdf ? (
                    <object data={previewReport.signed_url} type="application/pdf" className="h-[54vh] w-full rounded-md border border-border bg-white">
                      <iframe src={previewReport.signed_url} className="h-[54vh] w-full rounded-md border border-border" title={previewReport.title} />
                    </object>
                  ) : (
                    <div className="rounded-md border border-border bg-muted/30 p-2">
                      <img src={previewReport.signed_url} alt={previewReport.title} className="mx-auto max-h-[54vh] w-auto object-contain rounded" />
                    </div>
                  )
                ) : parsedRows.length === 0 ? (
                  <p className="py-12 text-center text-xs text-muted-foreground">Unable to load report preview.</p>
                ) : null}
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewReport(null)}>Close</Button>
            {previewReport?.signed_url && previewReport.file_name && (
              <Button asChild variant="outline">
                <a href={previewReport.signed_url} download={previewReport.file_name}>
                  <Download className="h-4 w-4" /> Download File
                </a>
              </Button>
            )}
            {previewReport && <Button asChild><Link href={`/print/report/${previewReport.id}`}><Printer className="h-4 w-4" /> Full Report Sheet</Link></Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={visitDialogOpen} onOpenChange={setVisitDialogOpen}>
        <DialogContent onClose={() => setVisitDialogOpen(false)}>
          <DialogHeader>
            <DialogTitle>New Consultation Visit</DialogTitle>
            <DialogDescription>Keep permanent Ref No #{patient.ref_no} and generate a new MR number &amp; OP Fee Bill.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRepeatVisit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Consultant Doctor</Label>
              <Select value={visitDoctorId} onChange={(e) => setVisitDoctorId(e.target.value)}>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {formatINR(d.consultation_fee)}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Chief Complaint</Label><Textarea value={visitComplaint} onChange={(e) => setVisitComplaint(e.target.value)} /></div>
            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-xs font-semibold text-foreground">Visit Vitals (optional)</p>
              <div className="grid grid-cols-3 gap-2">
                <Input type="number" value={rvSys} onChange={(e) => setRvSys(e.target.value)} placeholder="BP Sys (120)" className="h-8 text-xs bg-card" />
                <Input type="number" value={rvDia} onChange={(e) => setRvDia(e.target.value)} placeholder="BP Dia (80)" className="h-8 text-xs bg-card" />
                <Input type="number" value={rvPulse} onChange={(e) => setRvPulse(e.target.value)} placeholder="Pulse (76)" className="h-8 text-xs bg-card" />
                <Input type="number" step="0.1" value={rvTemp} onChange={(e) => setRvTemp(e.target.value)} placeholder="Temp °F" className="h-8 text-xs bg-card" />
                <Input type="number" value={rvSpo2} onChange={(e) => setRvSpo2(e.target.value)} placeholder="SpO2 %" className="h-8 text-xs bg-card" />
                <Input type="number" step="0.1" value={rvWeight} onChange={(e) => setRvWeight(e.target.value)} placeholder="Wt kg" className="h-8 text-xs bg-card" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Status</Label><Select value={visitPayStatus} onChange={(e) => setVisitPayStatus(e.target.value as "paid" | "pending")}><option value="paid">Paid</option><option value="pending">Pending</option></Select></div>
              <div className="space-y-1.5"><Label>Method</Label><Select value={visitPayMethod} disabled={visitPayStatus === "pending"} onChange={(e) => setVisitPayMethod(e.target.value as "cash" | "upi" | "card")}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option></Select></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVisitDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={creatingVisit}>{creatingVisit && <Loader2 className="h-4 w-4 animate-spin" />}Create Visit</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={vitalsOpen} onOpenChange={setVitalsOpen}>
        <DialogContent onClose={() => setVitalsOpen(false)}>
          <DialogHeader><DialogTitle>Record Patient Vitals</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveVitals} className="space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1"><Label>BP Sys</Label><Input type="number" value={vSys} onChange={(e) => setVSys(e.target.value)} placeholder="120" /></div>
              <div className="space-y-1"><Label>BP Dia</Label><Input type="number" value={vDia} onChange={(e) => setVDia(e.target.value)} placeholder="80" /></div>
              <div className="space-y-1"><Label>Pulse</Label><Input type="number" value={vPulse} onChange={(e) => setVPulse(e.target.value)} placeholder="76" /></div>
              <div className="space-y-1"><Label>Temp °F</Label><Input type="number" step="0.1" value={vTemp} onChange={(e) => setVTemp(e.target.value)} placeholder="98.6" /></div>
              <div className="space-y-1"><Label>SpO2 %</Label><Input type="number" value={vSpo2} onChange={(e) => setVSpo2(e.target.value)} placeholder="98" /></div>
              <div className="space-y-1"><Label>Weight kg</Label><Input type="number" step="0.1" value={vWeight} onChange={(e) => setVWeight(e.target.value)} placeholder="68" /></div>
              <div className="space-y-1"><Label>Height cm</Label><Input type="number" step="0.5" value={vHeight} onChange={(e) => setVHeight(e.target.value)} placeholder="170" /></div>
              <div className="space-y-1"><Label>Sugar</Label><Input type="number" value={vSugar} onChange={(e) => setVSugar(e.target.value)} placeholder="110" /></div>
            </div>
            <div className="space-y-1"><Label>Notes</Label><Input value={vNotes} onChange={(e) => setVNotes(e.target.value)} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVitalsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingVitals}>{savingVitals && <Loader2 className="h-4 w-4 animate-spin" />}Save Vitals</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={allergyOpen} onOpenChange={setAllergyOpen}>
        <DialogContent onClose={() => setAllergyOpen(false)}>
          <DialogHeader><DialogTitle>Record Patient Allergy</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveAllergy} className="space-y-3.5">
            <div className="space-y-1.5"><Label>Allergen *</Label><Input value={algName} onChange={(e) => setAlgName(e.target.value)} placeholder="e.g. Penicillin, Sulfa drugs, Peanuts" required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={algType} onChange={(e) => setAlgType(e.target.value as typeof algType)}>
                  <option value="drug">Drug</option><option value="food">Food</option><option value="environmental">Environmental</option><option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Severity</Label>
                <Select value={algSev} onChange={(e) => setAlgSev(e.target.value as typeof algSev)}>
                  <option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Reaction</Label><Input value={algReaction} onChange={(e) => setAlgReaction(e.target.value)} placeholder="e.g. Rash, breathing difficulty" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAllergyOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingAlg}>{savingAlg && <Loader2 className="h-4 w-4 animate-spin" />}Save Allergy</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Patient Personal Details */}
      <Dialog open={editPatientOpen} onOpenChange={setEditPatientOpen}>
        <DialogContent onClose={() => setEditPatientOpen(false)}>
          <DialogHeader>
            <DialogTitle>Edit Patient Personal Info</DialogTitle>
            <DialogDescription>
              Ref #{patient.ref_no} · Updates reflect across OP, Lab, Doctor &amp; Printed Sheets.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSavePatientInfo} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="ep-name">Full Name *</Label>
              <Input
                id="ep-name"
                value={epName}
                onChange={(e) => setEpName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ep-age">Age *</Label>
                <Input
                  id="ep-age"
                  type="number"
                  min={0}
                  max={130}
                  value={epAge}
                  onChange={(e) => setEpAge(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ep-gender">Gender *</Label>
                <Select
                  id="ep-gender"
                  value={epGender}
                  onChange={(e) => setEpGender(e.target.value)}
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Other</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-phone">Phone Number *</Label>
              <Input
                id="ep-phone"
                value={epPhone}
                onChange={(e) => setEpPhone(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-addr">Address / Village</Label>
              <Input
                id="ep-addr"
                value={epAddress}
                onChange={(e) => setEpAddress(e.target.value)}
                placeholder="City / Village / Address"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditPatientOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingPatient}>
                {savingPatient && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Patient Details
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Visit / Change Consultant Doctor */}
      <Dialog open={Boolean(editVisitTarget)} onOpenChange={(o) => !o && setEditVisitTarget(null)}>
        <DialogContent onClose={() => setEditVisitTarget(null)}>
          <DialogHeader>
            <DialogTitle>Edit Visit / Reassign Consultant Doctor</DialogTitle>
            <DialogDescription>
              {patient.name} (#{patient.ref_no}) · {editVisitTarget?.visit_number}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditVisit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="pp-edit-doc">Consultant Doctor</Label>
              <Select
                id="pp-edit-doc"
                value={evDoctorId}
                onChange={(e) => setEvDoctorId(e.target.value)}
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization}) — {formatINR(d.consultation_fee)}
                  </option>
                ))}
              </Select>
              {editVisitTarget && evDoctorId !== editVisitTarget.doctor_id && (
                <p className="text-[11px] text-brand-orange font-medium">
                  Changing doctor updates active prescriptions, OP consultation fee on the linked bill, and issues a fresh MR token for the selected doctor.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pp-edit-status">Visit Status</Label>
              <Select
                id="pp-edit-status"
                value={evStatus}
                onChange={(e) => setEvStatus(e.target.value)}
              >
                <option value="registered">Registered (Waiting for Doctor)</option>
                <option value="lab_ordered">At Lab</option>
                <option value="reports_ready">Reports Ready</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled (Mistaken Visit)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pp-edit-comp">Chief Complaint / Notes</Label>
              <Input
                id="pp-edit-comp"
                value={evComplaint}
                onChange={(e) => setEvComplaint(e.target.value)}
                placeholder="Reason for visit"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pp-edit-reason">Reason for Change (Audit Log)</Label>
              <Input
                id="pp-edit-reason"
                value={evReason}
                onChange={(e) => setEvReason(e.target.value)}
                placeholder="e.g. Patient transferred to Dr. Rajeshwari"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditVisitTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEditVisit}>
                {savingEditVisit && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Visit Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={ipDialogOpen} onOpenChange={setIpDialogOpen}>
        <DialogContent onClose={() => setIpDialogOpen(false)}>
          <DialogHeader><DialogTitle>Admit Patient to Ward &amp; Bed</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveIpAdmission} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Select Ward *</Label>
                <Select value={ipWardId} onChange={(e) => handleWardSelect(e.target.value)} required>
                  {wards.length === 0 ? (
                    <option value="">No wards configured</option>
                  ) : (
                    wards.map((w) => {
                      const avail = w.beds.filter((b) => b.status === "available").length;
                      return (
                        <option key={w.id} value={w.id}>
                          {w.name} ({avail} avail · {formatINR(w.daily_rate)}/d)
                        </option>
                      );
                    })
                  )}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Select Available Bed *</Label>
                <Select value={ipBedId} onChange={(e) => setIpBedId(e.target.value)} required>
                  {availableBedsInWard.length === 0 ? (
                    <option value="">No beds available in ward</option>
                  ) : (
                    availableBedsInWard.map((b) => (
                      <option key={b.id} value={b.id}>
                        Bed {b.bed_code}
                      </option>
                    ))
                  )}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Attending Doctor *</Label>
              <Select value={ipDoctorId} onChange={(e) => setIpDoctorId(e.target.value)} required>
                <option value="">Select doctor</option>
                {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Admission Reason / Diagnosis *</Label><Textarea value={ipDiagnosis} onChange={(e) => setIpDiagnosis(e.target.value)} placeholder="e.g. Fever observation, IV fluids" required /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIpDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingIp || !ipWardId || !ipBedId}>
                {savingIp && <Loader2 className="h-4 w-4 animate-spin" />}
                Admit to Bed
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
