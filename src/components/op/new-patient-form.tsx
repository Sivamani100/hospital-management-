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

  const hasDraft = Boolean(name || age || phone || address || chiefComplaint);

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[1.45fr_1fr] items-start pb-20 lg:pb-0">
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
    </form>
  );
}
