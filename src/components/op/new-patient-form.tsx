"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Loader2,
  Printer,
  Stethoscope,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { RefNoPill } from "@/components/status-badge";
import { cn, formatINR, GENDER_LABELS } from "@/lib/utils";
import type { Bill, Doctor, HospitalSettings, Patient, Visit } from "@/types/hospital";

interface CreatedResult {
  patient: Patient;
  visit: Visit;
  bill: Bill;
  doctor: Doctor;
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
  const [submitting, setSubmitting] = React.useState(false);
  const [duplicates, setDuplicates] = React.useState<Patient[]>([]);
  const [result, setResult] = React.useState<CreatedResult | null>(null);

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId) ?? null;

  // Duplicate phone warning check
  React.useEffect(() => {
    const digits = phone.replace(/\D/g, "");
    const timer = setTimeout(async () => {
      if (digits.length < 7) {
        setDuplicates([]);
        return;
      }
      const supabase = createClient();
      const { data } = await supabase
        .from("patients")
        .select("*")
        .ilike("phone", `%${digits}%`)
        .limit(3);
      setDuplicates((data ?? []) as Patient[]);
    }, digits.length < 7 ? 0 : 280);
    return () => clearTimeout(timer);
  }, [phone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Enter patient full name");
      return;
    }
    const ageNum = Number(age);
    if (!age || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
      toast.error("Enter a valid age (0–150)");
      return;
    }
    if (!phone.trim() || phone.trim().length < 4) {
      toast.error("Enter a valid phone number");
      return;
    }
    if (!selectedDoctor) {
      toast.error("Select a consultant doctor");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("register_op_visit", {
        p_name: name.trim(),
        p_gender: gender,
        p_age: ageNum,
        p_phone: phone.trim(),
        p_address: address.trim() || undefined,
        p_doctor_id: selectedDoctor.id,
        p_chief_complaint: chiefComplaint.trim() || undefined,
        p_payment_method: paymentMethod,
        p_payment_status: paymentStatus,
      });

      if (error) {
        toast.error(error.message || "Could not register patient");
        return;
      }

      const payload = data as unknown as CreatedResult;
      setResult(payload);
      toast.success(`Registered #${payload.patient.ref_no} — Bill generated`);
    } catch {
      toast.error("Unexpected error while registering patient");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="overflow-hidden">
          <div className="border-b border-border bg-brand-teal-soft/60 px-6 py-5 flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-teal text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Patient Registered
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                OP consultation visit and Fee Bill #{result.bill.bill_number} are saved.
              </p>
            </div>
          </div>

          <CardContent className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 rounded-lg border border-border bg-muted/30 p-4">
              <div>
                <p className="text-[11px] text-muted-foreground">Ref No</p>
                <p className="mt-1 font-mono text-base font-semibold text-brand-ink tabular-nums">
                  {result.patient.ref_no}
                </p>
                {result.visit.token_no != null && (
                  <p className="text-[11px] font-semibold text-brand-orange tabular-nums">
                    Token #T-{result.visit.token_no}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Patient</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {result.patient.name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {GENDER_LABELS[result.patient.gender]} · {result.patient.age} yrs
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Consultant</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {result.doctor.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Consultation Fee</p>
                <p className="mt-1 text-base font-semibold text-brand-teal tabular-nums">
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
              <Button asChild size="lg">
                <Link href={`/print/bill/${result.bill.id}`}>
                  <Printer className="h-4 w-4" />
                  Print Fee Bill
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href={`/print/op-sheet/${result.visit.id}`}>
                  <FileText className="h-4 w-4" />
                  Print OP Prescription Sheet
                </Link>
              </Button>
            </div>

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button asChild variant="secondary" size="sm">
                <Link href={`/op/patient/${result.patient.ref_no}`}>
                  Open Patient Profile (Add Tests)
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setResult(null);
                  setName("");
                  setAge("");
                  setPhone("");
                  setAddress("");
                  setChiefComplaint("");
                  setDuplicates([]);
                }}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register Another
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.45fr_1fr] items-start">
      {/* Left Form Column */}
      <div className="space-y-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border">
            <div>
              <CardTitle>Personal Details</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                A unique 6-digit reference number is assigned automatically.
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Next Ref No
              </p>
              <RefNoPill refNo={nextRefPreview} className="mt-1 text-sm" />
            </div>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">Full Name *</Label>
                <Input
                  id="p-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter patient full name"
                  required
                  autoFocus
                />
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
                        "h-9 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                        gender === g
                          ? "border-brand-teal bg-brand-teal-soft text-brand-teal"
                          : "border-input bg-white text-muted-foreground hover:bg-muted"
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
                  min={0}
                  max={150}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 32"
                  className="tabular-nums"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-phone">Phone Number *</Label>
                <Input
                  id="p-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="tabular-nums"
                  required
                />
              </div>
            </div>

            {duplicates.length > 0 && (
              <Alert variant="orange">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-brand-orange" />
                <div className="space-y-1.5 w-full">
                  <p className="font-medium">
                    Existing patient(s) found with this phone number:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {duplicates.map((dup) => (
                      <Link
                        key={dup.id}
                        href={`/op/patient/${dup.ref_no}`}
                        className="inline-flex items-center gap-1.5 rounded border border-brand-orange/30 bg-white px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-brand-orange"
                      >
                        <span className="font-mono">#{dup.ref_no}</span>
                        <span>{dup.name}</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                </div>
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-address">Address (optional)</Label>
                <Input
                  id="p-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Village / Area"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-complaint">Chief Complaint (optional)</Label>
                <Textarea
                  id="p-complaint"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="e.g. Fever for 2 days"
                  className="min-h-[36px] h-9 py-1.5 resize-none"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Consultant Doctor Cards */}
        <Card>
          <CardHeader className="pb-4 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-brand-teal" />
              Consultant Doctor *
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Fee is applied automatically from the hospital master list.
            </p>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {doctors.map((doc) => {
                const selected = doc.id === selectedDoctorId;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedDoctorId(doc.id)}
                    className={cn(
                      "flex flex-col items-start justify-between gap-2 rounded-lg border p-3.5 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-brand-teal bg-brand-teal-soft/55"
                        : "border-border bg-card hover:bg-muted/40"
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
                        <p className="mt-1 text-[10px] font-medium text-brand-teal">
                          {doctorAvailability[doc.id]
                            ? `Today: ${doctorAvailability[doc.id].hours} · ${doctorAvailability[doc.id].booked}/${doctorAvailability[doc.id].cap} booked`
                            : "No scheduled slot today"}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                          selected
                            ? "border-brand-teal bg-brand-teal text-white"
                            : "border-border bg-white"
                        )}
                      >
                        {selected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                      </span>
                    </div>

                    <div className="flex w-full items-center justify-between pt-1.5 border-t border-border/60">
                      <span className="text-[11px] text-muted-foreground">
                        OP Fee
                      </span>
                      <span className="text-sm font-semibold text-brand-teal tabular-nums">
                        {formatINR(doc.consultation_fee)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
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
            <div className="flex justify-between">
              <span className="text-muted-foreground">Patient</span>
              <span className="font-medium text-foreground truncate max-w-[180px]">
                {name.trim() || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Gender / Age</span>
              <span className="text-foreground tabular-nums">
                {GENDER_LABELS[gender]} · {age ? `${age} yrs` : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phone</span>
              <span className="text-foreground tabular-nums">
                {phone.trim() || "—"}
              </span>
            </div>
          </div>

          <Separator />

          <div className="space-y-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-foreground">
                  Consultation Fee
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {selectedDoctor?.name ?? "Select a doctor"}
                </p>
              </div>
              <span className="font-semibold text-foreground tabular-nums">
                {selectedDoctor ? formatINR(selectedDoctor.consultation_fee) : "₹0"}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md bg-brand-teal-soft px-3.5 py-2.5">
            <span className="text-xs font-semibold text-brand-teal">
              Total Payable
            </span>
            <span className="text-lg font-semibold text-brand-teal tabular-nums">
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
                      "h-8 rounded-md border text-xs font-medium capitalize transition-colors cursor-pointer",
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
                        "h-8 rounded-md border text-xs font-medium uppercase transition-colors cursor-pointer",
                        paymentMethod === m
                          ? "border-brand-teal bg-brand-teal-soft text-brand-teal"
                          : "border-input bg-white text-muted-foreground hover:bg-muted"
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
