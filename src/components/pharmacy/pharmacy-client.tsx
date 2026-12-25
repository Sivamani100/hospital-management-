"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileDown,
  Loader2,
  Minus,
  Pill,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { RefSearchBox } from "@/components/ref-search-box";
import { PaymentStatusBadge, RefNoPill } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { isExpired, isExpiringSoon, MEDICINE_FORMS } from "@/lib/constants";
import {
  cn,
  formatDate,
  formatDateTime,
  formatINR,
  formatINRStrict,
  GENDER_LABELS,
} from "@/lib/utils";
import type {
  Medicine,
  Patient,
  PatientAllergy,
  PrescriptionItem,
  PrescriptionWithItems,
} from "@/types/hospital";

interface CartItem {
  medicine: Medicine;
  quantity: number;
}

export interface RecentPharmacyBill {
  id: string;
  bill_number: string;
  grand_total: number;
  payment_status: string;
  payment_method: string;
  created_at: string;
  patients: { ref_no: string; name: string } | null;
}

export function PharmacyClient({
  recentBills,
  lowStockCount,
  todayRevenue,
  initialRefNo,
}: {
  recentBills: RecentPharmacyBill[];
  lowStockCount: number;
  todayRevenue: number;
  initialRefNo?: string;
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [patient, setPatient] = React.useState<Patient | null>(null);
  const [allergies, setAllergies] = React.useState<PatientAllergy[]>([]);
  const [latestDoctor, setLatestDoctor] = React.useState<string>("");
  const [latestVisitId, setLatestVisitId] = React.useState<string | null>(null);
  const [activeRx, setActiveRx] = React.useState<PrescriptionWithItems | null>(null);
  const [loadingRxIntoCart, setLoadingRxIntoCart] = React.useState(false);

  // Medicine autocomplete search state
  const [medQuery, setMedQuery] = React.useState("");
  const [medResults, setMedResults] = React.useState<Medicine[]>([]);
  const [medLoading, setMedLoading] = React.useState(false);
  const [medOpen, setMedOpen] = React.useState(false);
  const [medActiveIdx, setMedActiveIdx] = React.useState(0);
  const medBoxRef = React.useRef<HTMLDivElement>(null);
  const medInputRef = React.useRef<HTMLInputElement>(null);

  // Cart & billing state
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [discount, setDiscount] = React.useState("0");
  const [paymentStatus, setPaymentStatus] = React.useState<"paid" | "pending">("paid");
  const [paymentMethod, setPaymentMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [lastBill, setLastBill] = React.useState<{
    billId: string;
    billNumber: string;
    total: number;
    refNo: string;
    patientName: string;
  } | null>(null);

  // Quick Add Medicine dialog directly from Dispense counter
  const [addMedOpen, setAddMedOpen] = React.useState(false);
  const [savingMed, setSavingMed] = React.useState(false);
  const [newMed, setNewMed] = React.useState({
    name: "",
    generic_name: "",
    form: "TAB",
    strength: "",
    mrp: "",
    gst_percent: "12",
    stock_qty: "50",
    batch_no: "",
    expiry_date: "",
  });

  const handleQuickAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMed.name.trim()) return;
    setSavingMed(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("medicines")
        .insert({
          name: newMed.name.trim(),
          generic_name: newMed.generic_name.trim(),
          form: newMed.form,
          strength: newMed.strength.trim(),
          mrp: Number(newMed.mrp) || 0,
          gst_percent: Number(newMed.gst_percent) || 12,
          stock_qty: Number(newMed.stock_qty) || 0,
          reorder_level: 10,
          batch_no: newMed.batch_no.trim(),
          expiry_date: newMed.expiry_date || null,
          is_active: true,
        })
        .select("*")
        .single();
      if (error) {
        toast.error(
          error.code === "42501"
            ? "Permission blocked: run Migration 0010 in Supabase SQL Editor so pharmacists can add new tablets/syrups."
            : error.message
        );
        return;
      }
      toast.success(`Added ${newMed.name.trim()} to Pharmacy stock`);
      if (data) addMedicine(data as Medicine);
      setAddMedOpen(false);
      setNewMed({
        name: "",
        generic_name: "",
        form: "TAB",
        strength: "",
        mrp: "",
        gst_percent: "12",
        stock_qty: "50",
        batch_no: "",
        expiry_date: "",
      });
    } finally {
      setSavingMed(false);
    }
  };

  // Close med dropdown on outside click
  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (medBoxRef.current && !medBoxRef.current.contains(e.target as Node)) {
        setMedOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Load latest visit, doctor, active doctor Rx, and ACTIVE ALLERGIES when patient is selected
  const handleSelectPatient = React.useCallback(async (p: Patient) => {
    setPatient(p);
    setLastBill(null);
    setActiveRx(null);
    const supabase = createClient();
    const [{ data }, { data: alg }, { data: rxData }] = await Promise.all([
      supabase
        .from("visits")
        .select("id, doctors(name)")
        .eq("patient_id", p.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("patient_allergies")
        .select("*")
        .eq("patient_id", p.id)
        .eq("is_active", true),
      supabase
        .from("prescriptions")
        .select("*, doctors(id, name, qualifications, specialization, registration_no), prescription_items(*)")
        .eq("patient_id", p.id)
        .eq("status", "active")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    const visit = data as unknown as { id: string; doctors: { name: string } | null } | null;
    setLatestVisitId(visit?.id ?? null);
    setLatestDoctor(visit?.doctors?.name ?? "");
    setAllergies((alg ?? []) as PatientAllergy[]);
    if (rxData) {
      const typedRx = rxData as unknown as PrescriptionWithItems;
      typedRx.prescription_items = ([...(typedRx.prescription_items ?? [])] as PrescriptionItem[]).sort(
        (a, b) => a.sort_order - b.sort_order
      );
      setActiveRx(typedRx);
      if (typedRx.doctors?.name) setLatestDoctor(typedRx.doctors.name);
    }
    setTimeout(() => medInputRef.current?.focus(), 60);
  }, []);

  const handleLoadRxIntoCart = async () => {
    if (!activeRx || activeRx.prescription_items.length === 0) return;
    setLoadingRxIntoCart(true);
    try {
      const supabase = createClient();
      const ids = activeRx.prescription_items
        .map((it) => it.medicine_id)
        .filter((x): x is string => Boolean(x));

      const medById = new Map<string, Medicine>();
      if (ids.length > 0) {
        const { data } = await supabase
          .from("medicines")
          .select("*")
          .in("id", ids)
          .eq("is_active", true);
        for (const m of (data ?? []) as Medicine[]) {
          medById.set(m.id, m);
        }
      }

      let added = 0;
      const missing: string[] = [];
      for (const rxItem of activeRx.prescription_items) {
        let med = rxItem.medicine_id ? medById.get(rxItem.medicine_id) : undefined;
        if (!med) {
          const { data: fallbackList } = await supabase.rpc("search_medicines", {
            p_query: rxItem.medicine_name.slice(0, 12),
          });
          med = ((fallbackList ?? []) as Medicine[])[0];
        }
        if (!med || med.stock_qty <= 0 || isExpired(med.expiry_date)) {
          missing.push(rxItem.medicine_name);
          continue;
        }
        const desiredQty = Math.min(med.stock_qty, Math.max(1, rxItem.quantity));
        setCart((prev) => {
          const existing = prev.find((c) => c.medicine.id === med!.id);
          if (existing) {
            return prev.map((c) =>
              c.medicine.id === med!.id ? { ...c, quantity: desiredQty } : c
            );
          }
          return [...prev, { medicine: med!, quantity: desiredQty }];
        });
        added++;
      }

      if (added > 0) {
        toast.success(`Loaded ${added} prescribed medicine(s) from ${activeRx.rx_number}`);
      }
      if (missing.length > 0) {
        toast.warning(`Unavailable/custom Rx items: ${missing.join(", ")}`);
      }
    } finally {
      setLoadingRxIntoCart(false);
    }
  };

  React.useEffect(() => {
    if (!initialRefNo) return;
    const supabase = createClient();
    supabase
      .from("patients")
      .select("*")
      .eq("ref_no", initialRefNo.trim())
      .maybeSingle()
      .then(({ data }) => {
        if (data) handleSelectPatient(data as Patient);
      });
  }, [initialRefNo, handleSelectPatient]);

  // Alphabetical prefix medicine search via Postgres RPC
  React.useEffect(() => {
    const q = medQuery.trim();
    const timer = setTimeout(async () => {
      setMedLoading(true);
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("search_medicines", { p_query: q });
        setMedResults((data ?? []) as Medicine[]);
        setMedActiveIdx(0);
      } finally {
        setMedLoading(false);
      }
    }, 90);
    return () => clearTimeout(timer);
  }, [medQuery]);

  const addMedicine = (med: Medicine) => {
    if (isExpired(med.expiry_date)) {
      toast.error(`${med.name} (Batch ${med.batch_no || "—"}) is EXPIRED (${med.expiry_date}). Dispensing is blocked.`);
      return;
    }
    if (med.stock_qty <= 0) {
      toast.error(`${med.name} is out of stock`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.medicine.id === med.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + 1, med.stock_qty);
        return prev.map((c) =>
          c.medicine.id === med.id ? { ...c, quantity: nextQty } : c
        );
      }
      return [...prev, { medicine: med, quantity: 1 }];
    });
    setMedQuery("");
    setMedOpen(false);
    medInputRef.current?.focus();
  };

  const updateQty = (medId: string, qty: number) => {
    setCart((prev) =>
      prev.map((c) => {
        if (c.medicine.id !== medId) return c;
        const clamped = Math.max(1, Math.min(qty || 1, c.medicine.stock_qty));
        return { ...c, quantity: clamped };
      })
    );
  };

  const removeItem = (medId: string) => {
    setCart((prev) => prev.filter((c) => c.medicine.id !== medId));
  };

  // MRP is GST-inclusive (standard Indian pharmacy billing)
  const subtotal = cart.reduce(
    (s, c) => s + Number(c.medicine.mrp) * c.quantity,
    0
  );
  const taxIncluded = cart.reduce((s, c) => {
    const gross = Number(c.medicine.mrp) * c.quantity;
    const gst = Number(c.medicine.gst_percent || 0);
    return s + (gst > 0 ? gross - gross / (1 + gst / 100) : 0);
  }, 0);
  const discountNum = Math.min(Math.max(Number(discount) || 0, 0), subtotal);
  const grandTotal = Math.max(subtotal - discountNum, 0);

  const handleCheckout = async () => {
    if (!patient) {
      toast.error("Select a patient using Ref No first");
      return;
    }
    if (cart.length === 0) {
      toast.error("Add at least one medicine");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_pharmacy_bill", {
        p_patient_id: patient.id,
        p_visit_id: latestVisitId ?? undefined,
        p_items: cart.map((c) => ({
          medicine_id: c.medicine.id,
          quantity: c.quantity,
        })),
        p_discount: discountNum,
        p_payment_method: paymentMethod,
        p_payment_status: paymentStatus,
        p_prescribing_doctor: latestDoctor || undefined,
        p_notes: notes.trim() || undefined,
      });

      if (error) {
        toast.error(error.message || "Could not generate pharmacy bill");
        return;
      }

      const payload = data as unknown as {
        bill: { id: string; bill_number: string; grand_total: number };
      };
      setLastBill({
        billId: payload.bill.id,
        billNumber: payload.bill.bill_number,
        total: payload.bill.grand_total,
        refNo: patient.ref_no,
        patientName: patient.name,
      });
      setCart([]);
      setDiscount("0");
      setNotes("");
      if (activeRx) {
        const supabase = createClient();
        await supabase
          .from("prescriptions")
          .update({ status: "dispensed" })
          .eq("id", activeRx.id);
        setActiveRx(null);
      }

      toast.success(`Pharmacy Bill ${payload.bill.bill_number} created`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "todays_pharmacy")}</p>
          <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
            {formatINR(todayRevenue)}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "recent_bills")}</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-teal dark:text-[#7ad1d0] tabular-nums">
            {recentBills.length}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-lg border border-border border-t-2 border-t-brand-orange bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
            {lowStockCount > 0 && <AlertTriangle className="h-3.5 w-3.5 text-brand-orange" />}
            {t(lang, "low_stock_items")}
          </p>
          <p
            className={cn(
              "mt-1.5 text-2xl font-semibold tabular-nums",
              lowStockCount > 0 ? "text-brand-orange" : "text-foreground"
            )}
          >
            {lowStockCount}
          </p>
        </div>
      </div>

      {/* Success Banner after Bill #3 */}
      {lastBill && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-teal/25 bg-brand-teal-soft px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-brand-teal">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
            <span>
              Bill <span className="font-mono font-semibold">{lastBill.billNumber}</span> saved for{" "}
              <span className="font-mono">#{lastBill.refNo}</span> {lastBill.patientName} ({formatINRStrict(lastBill.total)})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm">
              <Link href={`/print/bill/${lastBill.billId}`}>
                <Printer className="h-3.5 w-3.5" />
                Print Pharmacy Bill
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setLastBill(null);
                setPatient(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Next Patient
            </Button>
          </div>
        </div>
      )}

      {/* Main Dispensing Grid */}
      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr] items-start">
        <div className="space-y-4">
          {/* Step 1: Patient Ref No Lookup */}
          <Card>
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle>{t(lang, "select_patient")}</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {!patient ? (
                <RefSearchBox
                  autoFocus
                  onSelect={handleSelectPatient}
                  placeholder={t(lang, "search_ref")}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-teal/25 bg-brand-teal-soft/50 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-card border border-border text-brand-teal dark:text-[#7ad1d0]">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <RefNoPill refNo={patient.ref_no} />
                        <p className="truncate text-sm font-semibold text-foreground">
                          {patient.name}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {GENDER_LABELS[patient.gender]} · {patient.age} yrs · Ph: {patient.phone}
                        {latestDoctor ? ` · ${latestDoctor}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/print/patient/${patient.ref_no}`}>
                        <FileDown className="h-3.5 w-3.5 text-brand-teal" /> Case PDF
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPatient(null);
                        setAllergies([]);
                        setActiveRx(null);
                        setLatestDoctor("");
                        setLatestVisitId(null);
                      }}
                    >
                      Change
                    </Button>
                  </div>
                </div>
              )}
              {patient && activeRx && (
                <div className="mt-3 rounded-lg border border-brand-teal/35 bg-brand-teal-soft/50 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <ClipboardList className="h-4 w-4 text-brand-teal" />
                      <span className="font-semibold text-brand-teal">
                        Doctor Prescription Ready ({activeRx.rx_number})
                      </span>
                      {activeRx.diagnosis && (
                        <span className="text-muted-foreground">· {activeRx.diagnosis}</span>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={loadingRxIntoCart}
                      onClick={handleLoadRxIntoCart}
                    >
                      {loadingRxIntoCart ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      Load All Rx into Bill ({activeRx.prescription_items.length})
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRx.prescription_items.map((it) => (
                      <Badge key={it.id} variant="outline" className="bg-card text-[11px] font-normal">
                        <strong className="font-medium mr-1">{it.medicine_name}</strong>
                        <span className="text-muted-foreground">
                          {it.dose_regimen} × {it.duration_days}d (Qty {it.quantity})
                        </span>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {patient && allergies.length > 0 && (
                <div className="mt-3 flex items-start gap-2.5 rounded-md border border-destructive/35 bg-[#fdf0eb] dark:bg-[#31170e] px-3.5 py-2.5 text-xs text-[#9a2e06] dark:text-[#ffb496]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" />
                  <div>
                    <p className="font-semibold">Patient Allergy Alert — Verify Before Dispensing</p>
                    <p className="mt-0.5">
                      {allergies.map((a) => `${a.allergen} (${a.severity})`).join(" · ")}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 2: Smart Alphabetical Medicine Search */}
          <Card>
            <CardHeader className="pb-3 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle>2. Add Medicines</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Type 2 letters (e.g. <span className="font-mono font-semibold text-foreground">do</span> for Dolo 650, or syrup name) — matching items appear alphabetically.
                </p>
              </div>
              <Button type="button" size="sm" variant="orange" onClick={() => setAddMedOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Tablet / Syrup
              </Button>
            </CardHeader>

            <CardContent className="p-4 space-y-4">
              <div ref={medBoxRef} className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={medInputRef}
                    value={medQuery}
                    onFocus={() => setMedOpen(true)}
                    onChange={(e) => {
                      setMedQuery(e.target.value);
                      setMedOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (!medOpen || medResults.length === 0) return;
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setMedActiveIdx((i) => (i + 1) % medResults.length);
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setMedActiveIdx((i) => (i - 1 + medResults.length) % medResults.length);
                      } else if (e.key === "Enter") {
                        e.preventDefault();
                        const chosen = medResults[medActiveIdx] ?? medResults[0];
                        if (chosen) addMedicine(chosen);
                      } else if (e.key === "Escape") {
                        setMedOpen(false);
                      }
                    }}
                    placeholder="Search medicine name (e.g. do, dolo, pan, syrup)..."
                    className="h-10 pl-9 pr-9"
                  />
                  {medLoading && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                </div>

                {medOpen && medResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-80 overflow-y-auto rounded-lg border border-border bg-card shadow-md">
                    <ul className="divide-y divide-border/70">
                      {medResults.map((m, idx) => {
                        const isLow = m.stock_qty <= m.reorder_level;
                        const expired = isExpired(m.expiry_date);
                        const expSoon = !expired && isExpiringSoon(m.expiry_date, 60);
                        return (
                          <li key={m.id}>
                            <button
                              type="button"
                              onMouseEnter={() => setMedActiveIdx(idx)}
                              onClick={() => addMedicine(m)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                                idx === medActiveIdx
                                  ? "bg-brand-teal-soft"
                                  : "hover:bg-muted/50",
                                (m.stock_qty <= 0 || expired) && "opacity-60"
                              )}
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge variant="outline" className="font-mono text-[10px]">
                                    {m.form}
                                  </Badge>
                                  <p className="text-sm font-medium text-foreground">
                                    {m.name}
                                  </p>
                                  {m.strength && (
                                    <span className="text-xs text-muted-foreground">
                                      {m.strength}
                                    </span>
                                  )}
                                  {expired && <Badge variant="destructive" className="text-[10px]">Expired — Blocked</Badge>}
                                  {expSoon && <Badge variant="orange" className="text-[10px]">Exp Soon</Badge>}
                                </div>
                                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                  {m.generic_name}
                                  {m.batch_no ? ` · Batch ${m.batch_no}` : ""}
                                  {m.expiry_date ? ` · Exp ${formatDate(m.expiry_date)}` : ""}
                                </p>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-sm font-semibold text-brand-teal tabular-nums">
                                  {formatINRStrict(m.mrp)}
                                </p>
                                <p
                                  className={cn(
                                    "text-[10px] font-medium tabular-nums",
                                    m.stock_qty <= 0
                                      ? "text-destructive"
                                      : isLow
                                        ? "text-brand-orange"
                                        : "text-muted-foreground"
                                  )}
                                >
                                  {m.stock_qty <= 0
                                    ? "Out of stock"
                                    : `${m.stock_qty} in stock`}
                                </p>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              {/* Cart Items Table */}
              {cart.length === 0 ? (
                <EmptyState
                  icon={Pill}
                  title="No medicines added yet"
                  description="Search by prefix above and press Enter to add tablets, syrups, or capsules."
                />
              ) : (
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Medicine</TableHead>
                        <TableHead className="text-center">Qty</TableHead>
                        <TableHead className="text-right">MRP</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="w-9" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cart.map((c) => {
                        const amount = Number(c.medicine.mrp) * c.quantity;
                        return (
                          <TableRow key={c.medicine.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="font-mono text-[10px]">
                                  {c.medicine.form}
                                </Badge>
                                <p className="font-medium text-foreground text-sm">
                                  {c.medicine.name}
                                </p>
                              </div>
                              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                {c.medicine.strength} · GST {c.medicine.gst_percent}% · Stock {c.medicine.stock_qty}
                              </p>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => updateQty(c.medicine.id, c.quantity - 1)}
                                  className="flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded border border-border bg-card hover:bg-muted cursor-pointer"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <Input
                                  type="number"
                                  min={1}
                                  max={c.medicine.stock_qty}
                                  value={c.quantity}
                                  onChange={(e) =>
                                    updateQty(c.medicine.id, Number(e.target.value))
                                  }
                                  className="h-9 sm:h-7 w-14 px-1 text-center text-xs tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateQty(c.medicine.id, c.quantity + 1)}
                                  className="flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded border border-border bg-card hover:bg-muted cursor-pointer"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                              {formatINRStrict(c.medicine.mrp)}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-foreground tabular-nums">
                              {formatINRStrict(amount)}
                            </TableCell>
                            <TableCell className="text-right">
                              <button
                                type="button"
                                onClick={() => removeItem(c.medicine.id)}
                                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                                aria-label={`Remove ${c.medicine.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Sticky Bill #3 Card */}
        <Card className="lg:sticky lg:top-[76px]">
          <div className="border-b border-border bg-muted/40 px-5 py-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">Pharmacy Bill</span>
            <span className="text-[11px] text-muted-foreground">Bill 3 of 3</span>
          </div>

          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Patient</span>
                <span className="font-medium text-foreground">
                  {patient ? `#${patient.ref_no} · ${patient.name}` : "Not selected"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Prescribing Doctor</span>
                <span className="text-foreground truncate max-w-[160px]">
                  {latestDoctor || "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items</span>
                <span className="tabular-nums font-medium">{cart.length}</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">MRP Subtotal</span>
                <span className="tabular-nums font-medium">{formatINRStrict(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Incl. GST</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatINRStrict(taxIncluded)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="phm-disc" className="text-muted-foreground font-normal">
                  Discount (₹)
                </Label>
                <Input
                  id="phm-disc"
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
              <span className="text-xs font-semibold text-brand-teal">Net Payable</span>
              <span className="text-lg font-semibold text-brand-teal tabular-nums">
                {formatINRStrict(grandTotal)}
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
                        : "border-input bg-card text-muted-foreground hover:bg-muted"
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
                          : "border-input bg-card text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phm-notes">Notes (optional)</Label>
              <Input
                id="phm-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 5-day course"
              />
            </div>

            <Button
              type="button"
              size="xl"
              className="w-full"
              disabled={submitting || !patient || cart.length === 0}
              onClick={handleCheckout}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Bill...
                </>
              ) : (
                <>
                  <Printer className="h-4 w-4" />
                  Generate Bill &amp; Print
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Pharmacy Bills */}
      {recentBills.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Recent Pharmacy Bills</CardTitle>
          </CardHeader>
          <ul className="divide-y divide-border sm:hidden">
            {recentBills.map((b) => (
              <li key={b.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-1">
                  <Link href={`/print/bill/${b.id}`} className="font-mono font-semibold text-brand-teal hover:underline">{b.bill_number}</Link>
                  {b.patients && (
                    <p className="text-sm font-medium truncate">#{b.patients.ref_no} · {b.patients.name}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <PaymentStatusBadge status={b.payment_status} />
                    <span className="font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</span>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link>
                </Button>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bill No</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Print</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentBills.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">
                      {b.bill_number}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {b.patients && (
                      <div className="flex items-center gap-2">
                        <RefNoPill refNo={b.patients.ref_no} />
                        <span className="text-sm font-medium">{b.patients.name}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {formatDateTime(b.created_at)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={b.payment_status} />
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatINRStrict(b.grand_total)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/print/bill/${b.id}`}>
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </Card>
      )}

      {/* Quick Add New Tablet / Syrup / Medicine Dialog */}
      <Dialog open={addMedOpen} onOpenChange={setAddMedOpen}>
        <DialogContent className="sm:max-w-lg" onClose={() => setAddMedOpen(false)}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-brand-orange" />
              Add New Medicine / Tablet / Syrup
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleQuickAddMedicine} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Medicine Name *</Label>
                <Input
                  value={newMed.name}
                  onChange={(e) => setNewMed((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Dolo 650, Azee 500"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Generic / Composition</Label>
                <Input
                  value={newMed.generic_name}
                  onChange={(e) => setNewMed((p) => ({ ...p, generic_name: e.target.value }))}
                  placeholder="e.g. Paracetamol"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Form *</Label>
                <Select value={newMed.form} onChange={(e) => setNewMed((p) => ({ ...p, form: e.target.value }))}>
                  {MEDICINE_FORMS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Strength</Label>
                <Input
                  value={newMed.strength}
                  onChange={(e) => setNewMed((p) => ({ ...p, strength: e.target.value }))}
                  placeholder="650mg / 100ml"
                />
              </div>
              <div className="space-y-1.5">
                <Label>MRP (₹) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={newMed.mrp}
                  onChange={(e) => setNewMed((p) => ({ ...p, mrp: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>GST %</Label>
                <Select value={newMed.gst_percent} onChange={(e) => setNewMed((p) => ({ ...p, gst_percent: e.target.value }))}>
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Opening Qty *</Label>
                <Input
                  type="number"
                  min={1}
                  value={newMed.stock_qty}
                  onChange={(e) => setNewMed((p) => ({ ...p, stock_qty: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Batch No</Label>
                <Input
                  value={newMed.batch_no}
                  onChange={(e) => setNewMed((p) => ({ ...p, batch_no: e.target.value }))}
                  placeholder="B-2026"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Expiry Date</Label>
              <Input
                type="date"
                value={newMed.expiry_date}
                onChange={(e) => setNewMed((p) => ({ ...p, expiry_date: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddMedOpen(false)}>Cancel</Button>
              <Button type="submit" variant="orange" disabled={savingMed}>
                {savingMed && <Loader2 className="h-4 w-4 animate-spin" />}
                Save &amp; Add to Bill
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
