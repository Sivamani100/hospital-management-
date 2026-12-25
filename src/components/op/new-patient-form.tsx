"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileText,
  Keyboard,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Stethoscope,
  UserPlus,
  X,
} from "lucide-react";
import { IdCardScanner } from "@/components/op/id-card-scanner";
import type { ParsedIdData } from "@/lib/id-card-parser";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { RefNoPill } from "@/components/status-badge";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { cn, formatINR, GENDER_LABELS } from "@/lib/utils";
import type { Bill, Doctor, HospitalSettings, Patient, Visit } from "@/types/hospital";

interface CreatedResult {
  patient: Patient;
  visit: Visit;
  bill: Bill;
  doctor: Doctor;
}

const DRAFT_KEY = "sh_op_new_patient_draft_v1";

const QUICK_COMPLAINTS = [
  "Fever & chills",
  "Cough & cold",
  "Body pain / weakness",
  "Stomach pain",
  "BP / Sugar review",
  "Follow-up checkup",
];

interface FieldErrors {
  name?: string;
  age?: string;
  phone?: string;
  doctor?: string;
}

export function NewPatientForm({
  doctors,
  nextRefPreview,
  settings,
  initialDoctorId,
  doctorAvailability = {},
}: {
  doctors: Doctor[];
  nextRefPreview: string;
  settings: HospitalSettings;
  initialDoctorId?: string;
  doctorAvailability?: Record<string, { hours: string; booked: number; cap: number }>;
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const nameInputRef = React.useRef<HTMLInputElement>(null);

  const [entryMode, setEntryMode] = React.useState<"manual" | "scan">("manual");
  const [scannedIdBadge, setScannedIdBadge] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [gender, setGender] = React.useState<"M" | "F" | "O">("M");
  const [age, setAge] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [chiefComplaint, setChiefComplaint] = React.useState("");
  const [selectedDoctorId, setSelectedDoctorId] = React.useState<string>(
    initialDoctorId && doctors.some((d) => d.id === initialDoctorId)
      ? initialDoctorId
      : doctors[0]?.id ?? ""
  );
  const [paymentStatus, setPaymentStatus] = React.useState<"paid" | "pending">("paid");
  const [paymentMethod, setPaymentMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [mobileStep, setMobileStep] = React.useState<1 | 2 | 3>(1);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [duplicates, setDuplicates] = React.useState<Patient[]>([]);
  const [result, setResult] = React.useState<CreatedResult | null>(null);
  const [copiedRef, setCopiedRef] = React.useState(false);

  // Optional Initial Vitals & Known Allergies at OP Registration
  const [vitalsExpanded, setVitalsExpanded] = React.useState(false);
  const [vSys, setVSys] = React.useState("");
  const [vDia, setVDia] = React.useState("");
  const [vPulse, setVPulse] = React.useState("");
  const [vTemp, setVTemp] = React.useState("");
  const [vSpo2, setVSpo2] = React.useState("");
  const [vWeight, setVWeight] = React.useState("");
  const [vHeight, setVHeight] = React.useState("");
  const [vSugar, setVSugar] = React.useState("");

  const [algInput, setAlgInput] = React.useState("");
  const [algType, setAlgType] = React.useState<"drug" | "food" | "environmental" | "other">("drug");
  const [algSeverity, setAlgSeverity] = React.useState<"mild" | "moderate" | "severe">("moderate");
  const [algReaction, setAlgReaction] = React.useState("");
  const [queuedAllergies, setQueuedAllergies] = React.useState<
    { allergen: string; allergy_type: "drug" | "food" | "environmental" | "other"; severity: "mild" | "moderate" | "severe"; reaction: string }[]
  >([]);

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId) ?? null;
  const phoneDigits = phone.replace(/\D/g, "");

  // Restore draft once on mount (if user accidentally refreshed mid-registration)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = window.sessionStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const d = JSON.parse(raw) as Partial<{
          name: string;
          gender: "M" | "F" | "O";
          age: string;
          phone: string;
          address: string;
          chiefComplaint: string;
          selectedDoctorId: string;
        }>;
        if (d.name) setName(d.name);
        if (d.gender && ["M", "F", "O"].includes(d.gender)) setGender(d.gender);
        if (d.age) setAge(d.age);
        if (d.phone) setPhone(d.phone);
        if (d.address) setAddress(d.address);
        if (d.chiefComplaint) setChiefComplaint(d.chiefComplaint);
        if (!initialDoctorId && d.selectedDoctorId && doctors.some((x) => x.id === d.selectedDoctorId)) {
          setSelectedDoctorId(d.selectedDoctorId);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [doctors, initialDoctorId]);

  // Autosave draft whenever user types
  React.useEffect(() => {
    if (result) return;
    try {
      if (!name && !age && !phone && !address && !chiefComplaint) {
        window.sessionStorage.removeItem(DRAFT_KEY);
        return;
      }
      window.sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ name, gender, age, phone, address, chiefComplaint, selectedDoctorId })
      );
    } catch {
      // Ignore storage errors
    }
  }, [name, gender, age, phone, address, chiefComplaint, selectedDoctorId, result]);

  // Duplicate phone warning check
  React.useEffect(() => {
    const timer = setTimeout(async () => {
      if (phoneDigits.length < 7) {
        setDuplicates([]);
        return;
      }
      const supabase = createClient();
      const { data } = await supabase
        .from("patients")
        .select("*")
        .ilike("phone", `%${phoneDigits}%`)
        .limit(3);
      setDuplicates((data ?? []) as Patient[]);
    }, phoneDigits.length < 7 ? 0 : 260);
    return () => clearTimeout(timer);
  }, [phoneDigits]);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Enter patient full name (at least 2 characters).";
    const ageNum = Number(age);
    if (!age.trim() || !Number.isFinite(ageNum) || !Number.isInteger(ageNum) || ageNum < 0 || ageNum > 150) {
      next.age = "Enter a whole age between 0 and 150.";
    }
    if (phoneDigits.length < 7) {
      next.phone = "Enter a valid mobile number (at least 7 digits; 10 digits recommended).";
    }
    if (!selectedDoctor) next.doctor = "Select a consultant doctor.";
    return next;
  };

  const resetForm = () => {
    setResult(null);
    setScannedIdBadge(null);
    setName("");
    setAge("");
    setPhone("");
    setAddress("");
    setChiefComplaint("");
    setErrors({});
    setDuplicates([]);
    setCopiedRef(false);
    setPaymentStatus("paid");
    setPaymentMethod("cash");
    setVSys("");
    setVDia("");
    setVPulse("");
    setVTemp("");
    setVSpo2("");
    setVWeight("");
    setVHeight("");
    setVSugar("");
    setAlgInput("");
    setAlgReaction("");
    setQueuedAllergies([]);
    setVitalsExpanded(false);
    setMobileStep(1);
    try {
      window.sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
    router.refresh();
    setTimeout(() => nameInputRef.current?.focus(), 60);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const fieldErrors = validate();
    setErrors(fieldErrors);
    const firstErr = Object.values(fieldErrors)[0];
    if (firstErr) {
      toast.error(firstErr);
      return;
    }
    if (!selectedDoctor) return;

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("register_op_visit", {
        p_name: name.trim(),
        p_gender: gender,
        p_age: Number(age),
        p_phone: phoneDigits.length === 10 ? phoneDigits : phone.trim(),
        p_address: address.trim() || undefined,
        p_doctor_id: selectedDoctor.id,
        p_chief_complaint: chiefComplaint.trim() || undefined,
        p_payment_method: paymentMethod,
        p_payment_status: paymentStatus,
      });

      if (error) {
        toast.error(error.message || "Could not register patient. Please try again.");
        return;
      }

      const payload = data as unknown as CreatedResult;
      if (!payload?.patient?.ref_no || !payload?.bill?.id) {
        toast.error("Registration response was incomplete. Refresh OP Desk to verify.");
        router.refresh();
        return;
      }

      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }

      // Persist optional Initial Vitals & Allergies for this new visit & patient
      const hasAnyVitals = Boolean(
        vSys || vDia || vPulse || vTemp || vSpo2 || vWeight || vHeight || vSugar
      );
      if (hasAnyVitals) {
        await supabase.from("patient_vitals").insert({
          patient_id: payload.patient.id,
          visit_id: payload.visit.id,
          bp_systolic: vSys ? Number(vSys) : null,
          bp_diastolic: vDia ? Number(vDia) : null,
          pulse: vPulse ? Number(vPulse) : null,
          temperature: vTemp ? Number(vTemp) : null,
          spo2: vSpo2 ? Number(vSpo2) : null,
          weight_kg: vWeight ? Number(vWeight) : null,
          height_cm: vHeight ? Number(vHeight) : null,
          blood_sugar: vSugar ? Number(vSugar) : null,
        });
      }

      const allergiesToInsert = [...queuedAllergies];
      if (algInput.trim()) {
        allergiesToInsert.push({
          allergen: algInput.trim(),
          allergy_type: algType,
          severity: algSeverity,
          reaction: algReaction.trim(),
        });
      }
      if (allergiesToInsert.length > 0) {
        await supabase.from("patient_allergies").insert(
          allergiesToInsert.map((a) => ({
            patient_id: payload.patient.id,
            allergen: a.allergen,
            allergy_type: a.allergy_type,
            severity: a.severity,
            reaction: a.reaction,
            is_active: true,
          }))
        );
      }

      setResult(payload);
      toast.success(`Registered #${payload.patient.ref_no} — Bill ${payload.bill.bill_number} ready`);
      router.refresh();
    } catch {
      toast.error("Network error while registering patient. Your typed details are still saved.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRef = async (refNo: string) => {
    try {
      await navigator.clipboard.writeText(refNo);
      setCopiedRef(true);
      toast.success(`Copied Ref No #${refNo}`);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      toast.error("Could not copy — note Ref No manually");
    }
  };

  if (result) {
    const docName = result.doctor?.name ?? selectedDoctor?.name ?? "Consultant";
    return (
      <div className="mx-auto max-w-3xl">
        <Card className="overflow-hidden border-brand-teal/35">
          <div className="border-b border-border bg-brand-teal-soft/70 px-5 py-5 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-teal text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Patient Registered Successfully
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Bill <span className="font-mono font-semibold text-foreground">{result.bill.bill_number}</span> saved — hand both slips to the patient.
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => handleCopyRef(result.patient.ref_no)}>
              {copiedRef ? <Check className="h-3.5 w-3.5 text-brand-teal" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedRef ? "Copied" : `Copy #${result.patient.ref_no}`}
            </Button>
          </div>

          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 rounded-lg border border-border bg-muted/35 p-4">
              <div>
                <p className="text-[11px] text-muted-foreground">Ref No</p>
                <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                  #{result.patient.ref_no}
                </p>
                {result.visit.token_no != null && (
                  <p className="text-xs font-semibold text-brand-orange tabular-nums">
                    MR No #MR-{result.visit.token_no}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Patient</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {result.patient.name}
                </p>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {GENDER_LABELS[result.patient.gender]} · {result.patient.age} yrs · {result.patient.phone}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Consultant</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {docName}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">OP Fee Bill</p>
                <p className="mt-1 text-lg font-bold text-brand-teal dark:text-[#7ad1d0] tabular-nums">
                  {formatINR(result.bill.grand_total)}
                </p>
                <p className="text-[11px] text-muted-foreground capitalize">
                  {result.bill.payment_status}
                  {result.bill.payment_status === "paid"
                    ? ` · ${result.bill.payment_method.toUpperCase()}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button asChild size="xl">
                <Link href={`/print/bill/${result.bill.id}`}>
                  <Printer className="h-4 w-4" />
                  1. Print Fee Bill
                </Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <Link href={`/print/op-sheet/${result.visit.id}`}>
                  <FileText className="h-4 w-4" />
                  2. Print OP Prescription Sheet
                </Link>
              </Button>
            </div>

            <Separator />

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <Button asChild variant="secondary" size="default" className="w-full sm:w-auto">
                <Link href={`/op/patient/${result.patient.ref_no}`}>
                  Open Patient Profile (Add Tests / Vitals)
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button variant="ghost" size="default" onClick={resetForm} className="w-full sm:w-auto">
                <UserPlus className="h-3.5 w-3.5" />
                Register Next Patient
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const goNextFromStep1 = () => {
    const all = validate();
    const step1Errs: FieldErrors = {};
    if (all.name) step1Errs.name = all.name;
    if (all.age) step1Errs.age = all.age;
    if (all.phone) step1Errs.phone = all.phone;
    setErrors(step1Errs);
    const firstErr = Object.values(step1Errs)[0];
    if (firstErr) {
      toast.error(firstErr);
      return;
    }
    setMobileStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasDraft = Boolean(name || age || phone || address || chiefComplaint);

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* ===================== MOBILE NATIVE 3-STEP FLOW (< 1024px) ===================== */}
      <div className="lg:hidden space-y-5 pb-8">
        {/* Curved Brand Teal Header with Circular Stepper */}
        <div className="-mx-3 -mt-4 sm:-mx-4 sm:-mt-5 bg-[#17504f] text-white px-4 pt-2 pb-6 rounded-b-[30px] shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <p className="text-[12px] font-medium text-white/75 uppercase tracking-wider">
                OP Registration
              </p>
              <h2 className="text-[20px] font-bold tracking-tight leading-tight">
                {mobileStep === 1
                  ? "Patient Details"
                  : mobileStep === 2
                    ? "Vitals & Allergies"
                    : "Doctor & OP Bill"}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hasDraft && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-white/15 px-3 text-[11px] font-medium text-white hover:bg-white/25 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              )}
              <span className="inline-flex h-8 items-center rounded-full bg-white text-[#17504f] px-3 font-mono text-xs font-bold tabular-nums shadow-xs">
                #{nextRefPreview}
              </span>
            </div>
          </div>

          {/* 1 — 2 — 3 Stepper */}
          <div className="flex items-center justify-between px-2">
            {([
              { num: 1 as const, label: "Details" },
              { num: 2 as const, label: "Vitals" },
              { num: 3 as const, label: "Doctor & Bill" },
            ]).map((st, idx) => {
              const isDone = mobileStep > st.num;
              const isActive = mobileStep === st.num;
              return (
                <React.Fragment key={st.num}>
                  <button
                    type="button"
                    onClick={() => {
                      if (st.num === 1 || isDone) setMobileStep(st.num);
                      else if (st.num === 2 && mobileStep === 1) goNextFromStep1();
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all",
                        isDone
                          ? "bg-[#22c55e] text-white"
                          : isActive
                            ? "bg-[#0c1212] text-white ring-2 ring-white/40"
                            : "bg-white/15 text-white/80 border border-white/30"
                      )}
                    >
                      {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} /> : st.num}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-medium",
                        isActive ? "text-white font-semibold" : "text-white/75"
                      )}
                    >
                      {st.label}
                    </span>
                  </button>
                  {idx < 2 && (
                    <div
                      className={cn(
                        "h-[2px] flex-1 mx-2 -mt-4 rounded-full transition-colors",
                        mobileStep > st.num ? "bg-[#22c55e]" : "bg-white/25"
                      )}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* STEP 1: Entry Mode Cards + Patient Info */}
        {mobileStep === 1 && (
          <div className="space-y-4">
            {/* 2-up Selection Cards with Top-Right Radio Circle */}
            <div>
              <p className="text-sm font-bold text-foreground mb-0.5">
                Choose Registration Method <span className="text-brand-orange">*</span>
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                Type details manually or scan Aadhaar / Voter / PAN card
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEntryMode("manual")}
                  className={cn(
                    "relative rounded-2xl border bg-card p-3.5 text-left transition-all cursor-pointer",
                    entryMode === "manual"
                      ? "border-[#17504f] ring-1 ring-[#17504f]/30 shadow-xs"
                      : "border-border"
                  )}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-muted text-foreground">
                      <Keyboard className="h-3.5 w-3.5" />
                    </span>
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border",
                        entryMode === "manual"
                          ? "border-[#17504f] bg-[#17504f] text-white"
                          : "border-border"
                      )}
                    >
                      {entryMode === "manual" && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </span>
                  </div>
                  <p className="text-[15px] font-bold text-foreground">Manual Entry</p>
                  <p className="text-[12px] text-muted-foreground mt-0.5">Quick name &amp; mobile</p>
                </button>

                <button
                  type="button"
                  onClick={() => setEntryMode("scan")}
                  className={cn(
                    "relative rounded-2xl border bg-card p-3.5 text-left transition-all cursor-pointer",
                    entryMode === "scan"
                      ? "border-[#17504f] ring-1 ring-[#17504f]/30 shadow-xs"
                      : "border-border"
                  )}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-brand-teal-soft text-[#17504f]">
                      <ScanLine className="h-3.5 w-3.5" />
                    </span>
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border",
                        entryMode === "scan"
                          ? "border-[#17504f] bg-[#17504f] text-white"
                          : "border-border"
                      )}
                    >
                      {entryMode === "scan" && <Check className="h-3 w-3" strokeWidth={2.5} />}
                    </span>
                  </div>
                  <p className="text-[15px] font-bold text-foreground">Scan Govt ID</p>
                  <p className="text-[12px] text-muted-foreground mt-0.5">Aadhaar, Voter, PAN</p>
                </button>
              </div>
            </div>

            {scannedIdBadge && (
              <div className="flex items-center gap-2 rounded-2xl bg-brand-teal-soft px-3.5 py-2 text-xs font-semibold text-[#17504f]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {scannedIdBadge}
              </div>
            )}

            {entryMode === "scan" && (
              <div className="rounded-2xl border border-border bg-card p-3.5">
                <IdCardScanner
                  onExtracted={(data: ParsedIdData) => {
                    if (data.name) setName(data.name);
                    if (data.age) setAge(data.age);
                    if (data.gender) setGender(data.gender);
                    if (data.phone) setPhone(data.phone);
                    if (data.address) setAddress(data.address);
                    setErrors({});
                    setScannedIdBadge(
                      `${data.idLabel}${data.idNumberMasked ? ` (${data.idNumberMasked})` : ""}`
                    );
                  }}
                  onReset={() => setScannedIdBadge(null)}
                />
              </div>
            )}

            {/* Form Inputs Card */}
            <div className="rounded-[22px] border border-border bg-card p-4 space-y-4 shadow-2xs">
              <div className="space-y-1.5">
                <Label htmlFor="m-p-name" className="text-xs font-semibold">
                  Full Name <span className="text-brand-orange">*</span>
                </Label>
                <Input
                  id="m-p-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Enter patient full name"
                  autoComplete="name"
                  className={cn(
                    "h-11 rounded-xl bg-muted/40",
                    errors.name && "border-destructive"
                  )}
                />
                {errors.name && <p className="text-[11px] font-medium text-destructive">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="m-p-age" className="text-xs font-semibold">
                    Age (yrs) <span className="text-brand-orange">*</span>
                  </Label>
                  <Input
                    id="m-p-age"
                    type="number"
                    min={0}
                    max={150}
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      if (errors.age) setErrors((p) => ({ ...p, age: undefined }));
                    }}
                    placeholder="e.g. 34"
                    className={cn(
                      "h-11 rounded-xl bg-muted/40",
                      errors.age && "border-destructive"
                    )}
                  />
                  {errors.age && <p className="text-[11px] font-medium text-destructive">{errors.age}</p>}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="m-p-phone" className="text-xs font-semibold">
                      Phone <span className="text-brand-orange">*</span>
                    </Label>
                    {phoneDigits.length > 0 && (
                      <span
                        className={cn(
                          "text-[10px] font-mono tabular-nums",
                          phoneDigits.length === 10
                            ? "text-[#17504f] dark:text-[#7ad1d0] font-semibold"
                            : "text-muted-foreground"
                        )}
                      >
                        {phoneDigits.length}/10
                      </span>
                    )}
                  </div>
                  <Input
                    id="m-p-phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="10-digit mobile"
                    className={cn(
                      "h-11 rounded-xl bg-muted/40",
                      errors.phone && "border-destructive"
                    )}
                  />
                  {errors.phone && <p className="text-[11px] font-medium text-destructive">{errors.phone}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Gender *</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["M", "F", "O"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={cn(
                        "h-11 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                        gender === g
                          ? "border-[#17504f] bg-brand-teal-soft text-[#17504f] dark:text-[#7ad1d0]"
                          : "border-input bg-muted/30 text-muted-foreground"
                      )}
                    >
                      {GENDER_LABELS[g]}
                    </button>
                  ))}
                </div>
              </div>

              {duplicates.length > 0 && (
                <Alert variant="orange" className="rounded-xl text-xs">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold">Existing record found on this phone</p>
                      <div className="flex flex-wrap gap-1.5">
                        {duplicates.map((d) => (
                          <Link
                            key={d.id}
                            href={`/op/patient/${d.ref_no}`}
                            className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold border border-border"
                          >
                            #{d.ref_no} {d.name}
                            <span className="text-muted-foreground">({d.age}/{d.gender})</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="m-p-complaint" className="text-xs font-semibold">
                  Chief Complaint
                </Label>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {QUICK_COMPLAINTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setChiefComplaint(c)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors",
                        chiefComplaint === c
                          ? "border-[#17504f] bg-brand-teal-soft text-[#17504f] dark:text-[#7ad1d0]"
                          : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <Input
                  id="m-p-complaint"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="Fever, cough, BP check..."
                  className="h-11 rounded-xl bg-muted/40"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-p-address" className="text-xs font-semibold">
                  Address / Village (Optional)
                </Label>
                <Input
                  id="m-p-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Locality or city"
                  className="h-11 rounded-xl bg-muted/40"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={goNextFromStep1}
              className="w-full h-12 rounded-full bg-[#0c1212] text-white text-sm font-semibold shadow-sm hover:bg-black/90 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              Next Step · Vitals &amp; Doctor
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* STEP 2: Vitals & Allergies */}
        {mobileStep === 2 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-[#17504f]" />
                  Initial Vitals (Optional)
                </p>
                <span className="text-[11px] text-muted-foreground">Skip if not taken</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">BP Systolic</Label>
                  <Input type="number" value={vSys} onChange={(e) => setVSys(e.target.value)} placeholder="120" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">BP Diastolic</Label>
                  <Input type="number" value={vDia} onChange={(e) => setVDia(e.target.value)} placeholder="80" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Pulse (bpm)</Label>
                  <Input type="number" value={vPulse} onChange={(e) => setVPulse(e.target.value)} placeholder="76" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Temp (°F)</Label>
                  <Input type="number" step="0.1" value={vTemp} onChange={(e) => setVTemp(e.target.value)} placeholder="98.6" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">SpO2 (%)</Label>
                  <Input type="number" value={vSpo2} onChange={(e) => setVSpo2(e.target.value)} placeholder="98" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Weight (kg)</Label>
                  <Input type="number" step="0.1" value={vWeight} onChange={(e) => setVWeight(e.target.value)} placeholder="65" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Height (cm)</Label>
                  <Input type="number" step="0.5" value={vHeight} onChange={(e) => setVHeight(e.target.value)} placeholder="168" className="h-11 rounded-xl bg-muted/40" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sugar (mg/dL)</Label>
                  <Input type="number" value={vSugar} onChange={(e) => setVSugar(e.target.value)} placeholder="110" className="h-11 rounded-xl bg-muted/40" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-brand-orange" />
                Known Allergies
              </p>
              <div className="flex flex-wrap gap-1.5">
                {["Penicillin", "Sulfa drugs", "NSAIDs", "Seafood"].map((quickAlg) => (
                  <button
                    key={quickAlg}
                    type="button"
                    onClick={() => {
                      if (queuedAllergies.some((x) => x.allergen.toLowerCase() === quickAlg.toLowerCase())) return;
                      setQueuedAllergies((prev) => [
                        ...prev,
                        { allergen: quickAlg, allergy_type: quickAlg === "Seafood" ? "food" : "drug", severity: "moderate", reaction: "" },
                      ]);
                    }}
                    className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    + {quickAlg}
                  </button>
                ))}
              </div>
              {queuedAllergies.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {queuedAllergies.map((a, idx) => (
                    <span
                      key={`${a.allergen}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
                    >
                      {a.allergen} ({a.severity})
                      <button
                        type="button"
                        onClick={() => setQueuedAllergies((prev) => prev.filter((_, i) => i !== idx))}
                        className="cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <Input
                    value={algInput}
                    onChange={(e) => setAlgInput(e.target.value)}
                    placeholder="Allergen (e.g. Amoxicillin, Dust)"
                    className="h-11 rounded-xl bg-muted/40 flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 rounded-xl px-4"
                    onClick={() => {
                      if (!algInput.trim()) return;
                      setQueuedAllergies((prev) => [
                        ...prev,
                        { allergen: algInput.trim(), allergy_type: algType, severity: algSeverity, reaction: algReaction.trim() },
                      ]);
                      setAlgInput("");
                      setAlgReaction("");
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select
                    value={algType}
                    onChange={(e) => setAlgType(e.target.value as typeof algType)}
                    className="h-10 rounded-xl bg-muted/40 text-xs"
                  >
                    <option value="drug">Type: Drug</option>
                    <option value="food">Type: Food</option>
                    <option value="environmental">Type: Environmental</option>
                    <option value="other">Type: Other</option>
                  </Select>
                  <Select
                    value={algSeverity}
                    onChange={(e) => setAlgSeverity(e.target.value as typeof algSeverity)}
                    className="h-10 rounded-xl bg-muted/40 text-xs"
                  >
                    <option value="mild">Severity: Mild</option>
                    <option value="moderate">Severity: Moderate</option>
                    <option value="severe">Severity: Severe</option>
                  </Select>
                </div>
                <Input
                  value={algReaction}
                  onChange={(e) => setAlgReaction(e.target.value)}
                  placeholder="Reaction notes (optional, e.g. skin rash)"
                  className="h-10 rounded-xl bg-muted/40 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-[1fr_1.6fr] gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileStep(1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-12 rounded-full bg-muted text-foreground text-sm font-semibold cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileStep(3);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-12 rounded-full bg-[#0c1212] text-white text-sm font-semibold shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
              >
                Next Step
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Consultant Doctor + Payment + Register */}
        {mobileStep === 3 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-bold text-foreground">
                Select Consultant Doctor <span className="text-brand-orange">*</span>
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {doctors.map((doc) => {
                  const selected = doc.id === selectedDoctorId;
                  const avail = doctorAvailability[doc.id];
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedDoctorId(doc.id);
                        if (errors.doctor) setErrors((p) => ({ ...p, doctor: undefined }));
                      }}
                      className={cn(
                        "rounded-2xl border bg-card p-3.5 text-left transition-all cursor-pointer flex items-center justify-between gap-3",
                        selected
                          ? "border-[#17504f] ring-1 ring-[#17504f]/30 bg-brand-teal-soft/35"
                          : "border-border"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{doc.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {doc.qualifications || doc.specialization}
                        </p>
                        {doc.registration_no && (
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            Reg: {doc.registration_no}
                          </p>
                        )}
                        <p
                          className={cn(
                            "mt-0.5 text-[10px] font-medium",
                            avail
                              ? avail.booked >= avail.cap
                                ? "text-brand-orange"
                                : "text-[#17504f] dark:text-[#7ad1d0]"
                              : "text-muted-foreground"
                          )}
                        >
                          {avail
                            ? `Today ${avail.hours} · ${avail.booked}/${avail.cap}${avail.booked >= avail.cap ? " (Full)" : " booked"}`
                            : "No scheduled slot today"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-sm font-bold text-[#17504f] dark:text-[#7ad1d0] tabular-nums">
                          {formatINR(doc.consultation_fee)}
                        </span>
                        <span
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-full border",
                            selected
                              ? "border-[#17504f] bg-[#17504f] text-white"
                              : "border-border"
                          )}
                        >
                          {selected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xs">
              <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                <span className="text-xs font-semibold text-foreground">OP Fee Bill Preview</span>
                <span className="text-[11px] font-medium text-muted-foreground">Bill 1 of 3</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <div>
                    <p className="text-xs font-semibold text-foreground">{settings.hospital_name}</p>
                    <p className="text-[10px] text-muted-foreground">{settings.tagline}</p>
                  </div>
                  <img src="/brand/logo-mark.png" alt="" className="h-5 w-auto object-contain" />
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Patient</span>
                    <span className="font-semibold text-foreground truncate max-w-[180px]">
                      {name.trim() || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Gender / Age · Phone</span>
                    <span className="text-foreground tabular-nums">
                      {GENDER_LABELS[gender]} · {age ? `${age}y` : "—"} · {phone.trim() || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 pt-1">
                    <span className="text-muted-foreground">
                      Consultation ({selectedDoctor?.name ?? "Select doctor"})
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {selectedDoctor ? formatINR(selectedDoctor.consultation_fee) : "₹0"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-brand-teal-soft px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-[#17504f] dark:text-[#7ad1d0]">
                    Total Payable
                  </span>
                  <span className="text-base font-bold text-[#17504f] dark:text-[#7ad1d0] tabular-nums">
                    {selectedDoctor ? formatINR(selectedDoctor.consultation_fee) : "₹0"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(["paid", "pending"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPaymentStatus(s)}
                      className={cn(
                        "h-10 rounded-xl border text-xs font-semibold capitalize cursor-pointer",
                        paymentStatus === s
                          ? s === "paid"
                            ? "border-[#17504f] bg-brand-teal-soft text-[#17504f]"
                            : "border-brand-orange bg-brand-orange-soft text-[#b53a07]"
                          : "border-input bg-muted/30 text-muted-foreground"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {paymentStatus === "paid" && (
                  <div className="grid grid-cols-3 gap-2">
                    {(["cash", "upi", "card"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={cn(
                          "h-10 rounded-xl border text-xs font-semibold uppercase cursor-pointer",
                          paymentMethod === m
                            ? "border-[#17504f] bg-brand-teal-soft text-[#17504f]"
                            : "border-input bg-muted/30 text-muted-foreground"
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-[1fr_1.7fr] gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="h-12 rounded-full bg-muted text-foreground text-sm font-semibold cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedDoctor}
                className="h-12 rounded-full bg-[#17504f] text-white text-sm font-semibold shadow-sm hover:bg-[#134241] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    Register &amp; Bill
                    <Printer className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ===================== DESKTOP LAYOUT (>= 1024px) UNTOUCHED ===================== */}
      <div className="hidden lg:grid gap-6 lg:grid-cols-[1.45fr_1fr] items-start pb-20 lg:pb-0">
      {/* Left Form Column */}
      <div className="space-y-5">
        <Card className="border-t-2 border-t-brand-teal">
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-4 border-b border-border">
            <div>
              <CardTitle className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-brand-orange" />
                {t(lang, "personal_details")}
              </CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Auto-saved locally while typing. Next 6-digit Ref No assigns on save.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {hasDraft && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  title="Clear draft"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              )}
              <div className="text-right">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Next Ref No
                </p>
                <RefNoPill refNo={nextRefPreview} className="mt-0.5 text-sm" />
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 sm:p-5 space-y-4">
            {/* Scan Govt ID vs Manual Entry Mode Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/35 p-1.5">
              <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setEntryMode("manual")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                    entryMode === "manual"
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  Manual Entry
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode("scan")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                    entryMode === "scan"
                      ? "bg-brand-teal text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ScanLine className="h-3.5 w-3.5" />
                  Scan Govt ID (Aadhaar / Voter / PAN)
                </button>
              </div>
              {scannedIdBadge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-teal-soft px-2.5 py-1 text-[11px] font-semibold text-brand-teal">
                  <CheckCircle2 className="h-3 w-3" />
                  {scannedIdBadge}
                </span>
              )}
            </div>

            {entryMode === "scan" && (
              <IdCardScanner
                onExtracted={(data: ParsedIdData) => {
                  if (data.name) setName(data.name);
                  if (data.age) setAge(data.age);
                  if (data.gender) setGender(data.gender);
                  if (data.phone) setPhone(data.phone);
                  if (data.address) setAddress(data.address);
                  setErrors({});
                  setScannedIdBadge(
                    `${data.idLabel}${data.idNumberMasked ? ` (${data.idNumberMasked})` : ""}`
                  );
                }}
                onReset={() => setScannedIdBadge(null)}
              />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">Full Name *</Label>
                <Input
                  ref={nameInputRef}
                  id="p-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Enter patient full name"
                  autoComplete="name"
                  autoFocus
                  aria-invalid={Boolean(errors.name)}
                  className={errors.name ? "border-destructive focus-visible:ring-destructive/20" : ""}
                />
                {errors.name && <p className="text-[11px] font-medium text-destructive">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Gender (M / F / O) *</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["M", "F", "O"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={cn(
                        "h-10 sm:h-9 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                        gender === g
                          ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                          : "border-input bg-card text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {GENDER_LABELS[g]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-age">Age (years) *</Label>
                <Input
                  id="p-age"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={150}
                  step={1}
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    if (errors.age) setErrors((p) => ({ ...p, age: undefined }));
                  }}
                  placeholder="e.g. 32"
                  aria-invalid={Boolean(errors.age)}
                  className={cn("tabular-nums", errors.age && "border-destructive")}
                />
                {errors.age && <p className="text-[11px] font-medium text-destructive">{errors.age}</p>}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="p-phone">Mobile / Phone Number *</Label>
                  {phoneDigits.length > 0 && (
                    <span
                      className={cn(
                        "text-[10px] font-mono tabular-nums",
                        phoneDigits.length === 10 ? "text-brand-teal dark:text-[#7ad1d0]" : "text-muted-foreground"
                      )}
                    >
                      {phoneDigits.length}/10 digits
                    </span>
                  )}
                </div>
                <Input
                  id="p-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="e.g. 9876543210"
                  aria-invalid={Boolean(errors.phone)}
                  className={cn("tabular-nums", errors.phone && "border-destructive")}
                />
                {errors.phone && <p className="text-[11px] font-medium text-destructive">{errors.phone}</p>}
              </div>
            </div>

            {duplicates.length > 0 && (
              <Alert variant="orange">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-brand-orange" />
                <div className="space-y-1.5 w-full">
                  <p className="font-medium">
                    Already registered with this phone? Open existing profile instead:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {duplicates.map((dup) => (
                      <Link
                        key={dup.id}
                        href={`/op/patient/${dup.ref_no}`}
                        className="inline-flex items-center gap-1.5 rounded border border-brand-orange/35 bg-card px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:border-brand-orange"
                      >
                        <span className="font-mono font-semibold">#{dup.ref_no}</span>
                        <span>{dup.name}</span>
                        <span className="text-muted-foreground">({dup.age}/{dup.gender})</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                </div>
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-address">Village / Area (optional)</Label>
                <Input
                  id="p-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Kukatpally, Hyderabad"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-complaint">Chief Complaint (optional)</Label>
                <Textarea
                  id="p-complaint"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="e.g. Fever for 2 days"
                  className="min-h-[40px] sm:min-h-[36px] py-2 sm:py-1.5 resize-none"
                />
              </div>
            </div>

            {/* Quick 1-tap complaint chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground mr-0.5">Quick add:</span>
              {QUICK_COMPLAINTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setChiefComplaint(chip)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    chiefComplaint === chip
                      ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                      : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {chip}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Optional Initial Vitals & Known Allergies */}
        <Card>
          <button
            type="button"
            onClick={() => setVitalsExpanded((v) => !v)}
            aria-expanded={vitalsExpanded}
            className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-muted/25 transition-colors cursor-pointer"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Activity className="h-4 w-4 text-brand-teal" />
                Vitals &amp; Allergies (Optional)
              </p>
              <p className="text-xs text-muted-foreground">
                Record BP, Pulse, Temp, SpO2, Weight, Sugar &amp; drug/food allergies right at check-in.
              </p>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                vitalsExpanded && "rotate-180 text-brand-teal"
              )}
            />
          </button>

          {vitalsExpanded && (
            <CardContent className="border-t border-border p-4 sm:p-5 space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-foreground">Vital Signs</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">BP Systolic</Label>
                    <Input type="number" value={vSys} onChange={(e) => setVSys(e.target.value)} placeholder="120" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">BP Diastolic</Label>
                    <Input type="number" value={vDia} onChange={(e) => setVDia(e.target.value)} placeholder="80" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Pulse (/min)</Label>
                    <Input type="number" value={vPulse} onChange={(e) => setVPulse(e.target.value)} placeholder="76" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Temp (°F)</Label>
                    <Input type="number" step="0.1" value={vTemp} onChange={(e) => setVTemp(e.target.value)} placeholder="98.6" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">SpO2 (%)</Label>
                    <Input type="number" value={vSpo2} onChange={(e) => setVSpo2(e.target.value)} placeholder="98" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Weight (kg)</Label>
                    <Input type="number" step="0.1" value={vWeight} onChange={(e) => setVWeight(e.target.value)} placeholder="65" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Height (cm)</Label>
                    <Input type="number" step="0.5" value={vHeight} onChange={(e) => setVHeight(e.target.value)} placeholder="168" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Sugar (mg/dL)</Label>
                    <Input type="number" value={vSugar} onChange={(e) => setVSugar(e.target.value)} placeholder="110" />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-brand-orange" />
                    Known Allergies
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["Penicillin", "Sulfa drugs", "NSAIDs", "Seafood"].map((quickAlg) => (
                      <button
                        key={quickAlg}
                        type="button"
                        onClick={() => {
                          if (queuedAllergies.some((x) => x.allergen.toLowerCase() === quickAlg.toLowerCase())) return;
                          setQueuedAllergies((prev) => [
                            ...prev,
                            { allergen: quickAlg, allergy_type: quickAlg === "Seafood" ? "food" : "drug", severity: "moderate", reaction: "" },
                          ]);
                        }}
                        className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        + {quickAlg}
                      </button>
                    ))}
                  </div>
                </div>

                {queuedAllergies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {queuedAllergies.map((a, idx) => (
                      <span
                        key={`${a.allergen}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
                      >
                        {a.allergen} ({a.severity})
                        <button
                          type="button"
                          onClick={() =>
                            setQueuedAllergies((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove allergy"
                          className="cursor-pointer opacity-75 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-[1.5fr_1fr_1fr_auto] items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Allergen Name</Label>
                    <Input
                      value={algInput}
                      onChange={(e) => setAlgInput(e.target.value)}
                      placeholder="e.g. Amoxicillin, Dust"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Type</Label>
                    <Select value={algType} onChange={(e) => setAlgType(e.target.value as typeof algType)}>
                      <option value="drug">Drug</option>
                      <option value="food">Food</option>
                      <option value="environmental">Environmental</option>
                      <option value="other">Other</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Severity</Label>
                    <Select value={algSeverity} onChange={(e) => setAlgSeverity(e.target.value as typeof algSeverity)}>
                      <option value="mild">Mild</option>
                      <option value="moderate">Moderate</option>
                      <option value="severe">Severe</option>
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!algInput.trim()) return;
                      setQueuedAllergies((prev) => [
                        ...prev,
                        {
                          allergen: algInput.trim(),
                          allergy_type: algType,
                          severity: algSeverity,
                          reaction: algReaction.trim(),
                        },
                      ]);
                      setAlgInput("");
                      setAlgReaction("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
                <Input
                  value={algReaction}
                  onChange={(e) => setAlgReaction(e.target.value)}
                  placeholder="Reaction notes (optional, e.g. skin rash, hives)"
                  className="text-xs"
                />
              </div>
            </CardContent>
          )}
        </Card>

        {/* Consultant Doctor Cards */}
        <Card>
          <CardHeader className="pb-4 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-brand-teal" />
              Consultant Doctor *
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Fee and today&apos;s live slot availability load automatically from Admin Schedules.
            </p>
            {errors.doctor && <p className="text-[11px] font-medium text-destructive">{errors.doctor}</p>}
          </CardHeader>
          <CardContent className="p-4 sm:p-5">
            {doctors.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No active doctors configured. Ask Administrator to activate doctors in Master Catalog.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {doctors.map((doc) => {
                  const selected = doc.id === selectedDoctorId;
                  const avail = doctorAvailability[doc.id];
                  const full = avail && avail.booked >= avail.cap;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedDoctorId(doc.id);
                        if (errors.doctor) setErrors((p) => ({ ...p, doctor: undefined }));
                      }}
                      className={cn(
                        "flex flex-col items-start justify-between gap-2 rounded-lg border p-3.5 text-left transition-colors cursor-pointer",
                        selected
                          ? "border-brand-teal bg-brand-teal-soft/60"
                          : "border-border bg-card hover:bg-muted/45"
                      )}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground leading-snug">
                            {doc.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground truncate">
                            {doc.qualifications || doc.specialization}
                          </p>
                          {doc.registration_no && (
                            <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                              Reg: {doc.registration_no}
                            </p>
                          )}
                          <p
                            className={cn(
                              "mt-1 text-[10px] font-medium",
                              avail
                                ? full
                                  ? "text-brand-orange"
                                  : "text-brand-teal dark:text-[#7ad1d0]"
                                : "text-muted-foreground"
                            )}
                          >
                            {avail
                              ? `Today ${avail.hours} · ${avail.booked}/${avail.cap}${full ? " (Full)" : " booked"}`
                              : "No scheduled slot today"}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                            selected
                              ? "border-brand-teal bg-brand-teal text-white"
                              : "border-border bg-card"
                          )}
                        >
                          {selected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                        </span>
                      </div>

                      <div className="flex w-full items-center justify-between pt-1.5 border-t border-border/60">
                        <span className="text-[11px] text-muted-foreground">
                          OP Fee
                        </span>
                        <span className="text-sm font-semibold text-brand-teal dark:text-[#7ad1d0] tabular-nums">
                          {formatINR(doc.consultation_fee)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right Sticky Live Bill #1 Preview */}
      <Card className="lg:sticky lg:top-[76px] overflow-hidden">
        <div className="border-b border-border bg-muted/40 px-5 py-3.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            OP Fee Bill Preview
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            Bill 1 of 3
          </span>
        </div>

        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <p className="text-sm font-semibold text-brand-ink">
                {settings.hospital_name}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {settings.tagline}
              </p>
            </div>
            <img
              src="/brand/logo-mark.png"
              alt=""
              className="h-6 w-auto object-contain"
            />
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Patient</span>
              <span className="font-medium text-foreground truncate max-w-[180px]">
                {name.trim() || "—"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Gender / Age</span>
              <span className="text-foreground tabular-nums">
                {GENDER_LABELS[gender]} · {age ? `${age} yrs` : "—"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Phone</span>
              <span className="text-foreground tabular-nums">
                {phone.trim() || "—"}
              </span>
            </div>
          </div>

          <Separator />

          <div className="flex items-start justify-between gap-2 text-xs">
            <div>
              <p className="font-medium text-foreground">Consultation Fee</p>
              <p className="text-[11px] text-muted-foreground">
                {selectedDoctor?.name ?? "Select a doctor"}
              </p>
            </div>
            <span className="font-semibold text-foreground tabular-nums">
              {selectedDoctor ? formatINR(selectedDoctor.consultation_fee) : "₹0"}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-md bg-brand-teal-soft px-3.5 py-2.5">
            <span className="text-xs font-semibold text-brand-teal dark:text-[#7ad1d0]">
              Total Payable
            </span>
            <span className="text-lg font-semibold text-brand-teal dark:text-[#7ad1d0] tabular-nums">
              {selectedDoctor ? formatINR(selectedDoctor.consultation_fee) : "₹0"}
            </span>
          </div>

          {/* Payment controls */}
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <Label>Payment Status</Label>
              <div className="grid grid-cols-2 gap-1.5">
                {(["paid", "pending"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPaymentStatus(s)}
                    className={cn(
                      "h-10 sm:h-8 rounded-md border text-xs font-medium capitalize transition-colors cursor-pointer",
                      paymentStatus === s
                        ? s === "paid"
                          ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                          : "border-brand-orange bg-brand-orange-soft text-[#b53a07] dark:text-[#ff9e74]"
                        : "border-input bg-card text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {paymentStatus === "paid" && (
              <div className="space-y-1.5">
                <Label>Payment Method</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["cash", "upi", "card"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={cn(
                        "h-10 sm:h-8 rounded-md border text-xs font-medium uppercase transition-colors cursor-pointer",
                        paymentMethod === m
                          ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                          : "border-input bg-card text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Button
            type="submit"
            size="xl"
            className="w-full"
            disabled={submitting || !selectedDoctor}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Registering...
              </>
            ) : (
              <>
                Register &amp; Generate Bill
                <Printer className="h-4 w-4" />
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      </div>
    </form>
  );
}
