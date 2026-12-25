"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  FlaskConical,
  HeartPulse,
  Loader2,
  Phone,
  Pill,
  Plus,
  Printer,
  ReceiptText,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select } from "@/components/ui/select";
import {
  LabStatusBadge,
  PaymentStatusBadge,
  RefNoPill,
  VisitStatusBadge,
} from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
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
  type DischargeSummary,
  type Doctor,
  type IpAdmission,
  type LabOrderItem,
  type LabReport,
  type Patient,
  type PatientAllergy,
  type PatientVitals,
  type PrescriptionWithItems,
  type Visit,
} from "@/types/hospital";

export type DoctorChartVisitRow = Visit & {
  doctors: Pick<Doctor, "id" | "name" | "specialization"> | null;
};

export type DoctorChartPrescriptionRow = PrescriptionWithItems & {
  doctors: Pick<
    Doctor,
    "id" | "name" | "qualifications" | "specialization" | "registration_no"
  > | null;
};

export type DoctorChartLabOrderRow = {
  id: string;
  order_number: string;
  visit_id: string | null;
  status: string;
  payment_status: string;
  clinical_notes: string | null;
  sent_at: string | null;
  created_at: string;
  lab_order_items: LabOrderItem[];
};

export type DoctorChartReportRow = LabReport & {
  signed_url: string | null;
};

export type DoctorChartPharmacySaleRow = {
  id: string;
  sale_number: string;
  visit_id: string | null;
  bill_id: string | null;
  prescribing_doctor: string | null;
  created_at: string;
  pharmacy_sale_items: {
    id: string;
    medicine_id: string | null;
    medicine_name_snapshot: string;
    form_snapshot: string;
    strength_snapshot: string;
    quantity: number;
    unit_price_snapshot: number;
    line_total: number;
  }[];
};

export type DoctorChartIpRow = IpAdmission & {
  doctors: Pick<Doctor, "name"> | null;
  discharge_summaries: DischargeSummary | DischargeSummary[] | null;
};

export type DoctorChartFollowupRow = {
  id: string;
  doctor_id: string | null;
  due_date: string;
  reason: string;
  status: string;
  notes: string;
  created_at: string;
};

type UnifiedMedHistoryItem = {
  id: string;
  source: "doctor_rx" | "pharmacy_sale";
  date: string;
  code: string;
  doctorName: string | null;
  diagnosis: string | null;
  notes: string | null;
  followUpDate: string | null;
  printHref: string | null;
  printLabel: string | null;
  items: {
    id: string;
    name: string;
    meta: string;
    regimenLine: string;
    instructions?: string | null;
  }[];
};

export function DoctorPatientChartClient({
  patient,
  doctorId,
  isAdmin,
  staffId,
  visits,
  prescriptions,
  labOrders,
  reports,
  pharmacySales,
  vitals: initialVitals,
  allergies: initialAllergies,
  ipAdmissions,
  followups,
}: {
  patient: Patient;
  doctorId: string | null;
  isAdmin: boolean;
  staffId: string;
  visits: DoctorChartVisitRow[];
  prescriptions: DoctorChartPrescriptionRow[];
  labOrders: DoctorChartLabOrderRow[];
  reports: DoctorChartReportRow[];
  pharmacySales: DoctorChartPharmacySaleRow[];
  vitals: PatientVitals[];
  allergies: PatientAllergy[];
  ipAdmissions: DoctorChartIpRow[];
  followups: DoctorChartFollowupRow[];
}) {
  const router = useRouter();

  const [vitals, setVitals] = React.useState<PatientVitals[]>(initialVitals);
  const [allergies, setAllergies] = React.useState<PatientAllergy[]>(initialAllergies);
  const [showVitalsForm, setShowVitalsForm] = React.useState(false);
  const [savingVitals, setSavingVitals] = React.useState(false);
  const [bpSystolic, setBpSystolic] = React.useState("");
  const [bpDiastolic, setBpDiastolic] = React.useState("");
  const [pulseVal, setPulseVal] = React.useState("");
  const [tempF, setTempF] = React.useState("");
  const [spo2, setSpo2] = React.useState("");
  const [weightKg, setWeightKg] = React.useState("");
  const [heightCm, setHeightCm] = React.useState("");
  const [bloodSugar, setBloodSugar] = React.useState("");

  const [showAllergyForm, setShowAllergyForm] = React.useState(false);
  const [savingAllergy, setSavingAllergy] = React.useState(false);
  const [allergen, setAllergen] = React.useState("");
  const [severity, setSeverity] = React.useState("moderate");
  const [reaction, setReaction] = React.useState("");

  const activeAllergies = React.useMemo(
    () => allergies.filter((a) => a.is_active),
    [allergies]
  );

  const preferredConsultVisit = React.useMemo(() => {
    if (doctorId) {
      const ownVisit = visits.find((v) => v.doctor_id === doctorId);
      if (ownVisit) return ownVisit;
    }
    return isAdmin ? visits[0] ?? null : null;
  }, [visits, doctorId, isAdmin]);

  const latestVisit = visits[0] ?? null;
  const latestVitals = vitals[0] ?? null;

  const visitIdSet = React.useMemo(() => new Set(visits.map((v) => v.id)), [visits]);

  const rxByVisitId = React.useMemo(() => {
    const map = new Map<string, DoctorChartPrescriptionRow[]>();
    for (const rx of prescriptions) {
      const list = map.get(rx.visit_id) ?? [];
      list.push(rx);
      map.set(rx.visit_id, list);
    }
    return map;
  }, [prescriptions]);

  const salesByVisitId = React.useMemo(() => {
    const map = new Map<string, DoctorChartPharmacySaleRow[]>();
    for (const sale of pharmacySales) {
      if (!sale.visit_id) continue;
      const list = map.get(sale.visit_id) ?? [];
      list.push(sale);
      map.set(sale.visit_id, list);
    }
    return map;
  }, [pharmacySales]);

  const unlinkedSales = React.useMemo(
    () => pharmacySales.filter((s) => !s.visit_id || !visitIdSet.has(s.visit_id)),
    [pharmacySales, visitIdSet]
  );

  const labOrdersByVisitId = React.useMemo(() => {
    const map = new Map<string, DoctorChartLabOrderRow[]>();
    for (const lo of labOrders) {
      if (!lo.visit_id) continue;
      const list = map.get(lo.visit_id) ?? [];
      list.push(lo);
      map.set(lo.visit_id, list);
    }
    return map;
  }, [labOrders]);

  const reportsByOrderId = React.useMemo(() => {
    const map = new Map<string, DoctorChartReportRow[]>();
    for (const rep of reports) {
      if (!rep.lab_order_id) continue;
      const list = map.get(rep.lab_order_id) ?? [];
      list.push(rep);
      map.set(rep.lab_order_id, list);
    }
    return map;
  }, [reports]);

  // Unified chronological medication history combining Doctor Prescriptions + Pharmacy Dispenses
  const unifiedMedicationHistory = React.useMemo<UnifiedMedHistoryItem[]>(() => {
    const items: UnifiedMedHistoryItem[] = [
      ...prescriptions.map((rx) => ({
        id: `rx-${rx.id}`,
        source: "doctor_rx" as const,
        date: rx.created_at,
        code: rx.rx_number,
        doctorName: rx.doctors?.name ?? null,
        diagnosis: rx.diagnosis,
        notes: [rx.clinical_notes, rx.advice].filter(Boolean).join(" · ") || null,
        followUpDate: rx.follow_up_date,
        printHref: `/print/op-sheet/${rx.visit_id}`,
        printLabel: "OP + Rx Sheet",
        items: [...(rx.prescription_items ?? [])]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((it) => ({
            id: it.id,
            name: it.medicine_name,
            meta: [it.dosage_form, it.strength].filter(Boolean).join(" "),
            regimenLine: `${it.dose_regimen} · ${it.timing} · ${it.duration_days}d · Qty ${it.quantity}`,
            instructions: it.instructions,
          })),
      })),
      ...pharmacySales.map((sale) => ({
        id: `sale-${sale.id}`,
        source: "pharmacy_sale" as const,
        date: sale.created_at,
        code: sale.sale_number,
        doctorName: sale.prescribing_doctor,
        diagnosis: null,
        notes: null,
        followUpDate: null,
        printHref: sale.bill_id ? `/print/bill/${sale.bill_id}` : null,
        printLabel: sale.bill_id ? "Bill Receipt" : null,
        items: (sale.pharmacy_sale_items ?? []).map((it) => ({
          id: it.id,
          name: it.medicine_name_snapshot,
          meta: [it.form_snapshot, it.strength_snapshot].filter(Boolean).join(" "),
          regimenLine: `Qty ${it.quantity} · ${formatINR(it.line_total)}`,
        })),
      })),
    ];

    return items.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [prescriptions, pharmacySales]);

  async function handleSaveVitals(e: React.FormEvent) {
    e.preventDefault();
    const sugarNum = bloodSugar.trim() ? Number(bloodSugar.trim()) : null;
    if (sugarNum !== null && Number.isNaN(sugarNum)) {
      toast.error("Blood sugar must be a numeric value (mg/dL)");
      return;
    }

    setSavingVitals(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("patient_vitals")
        .insert({
          patient_id: patient.id,
          bp_systolic: bpSystolic ? Number(bpSystolic) : null,
          bp_diastolic: bpDiastolic ? Number(bpDiastolic) : null,
          pulse: pulseVal ? Number(pulseVal) : null,
          temperature: tempF ? Number(tempF) : null,
          spo2: spo2 ? Number(spo2) : null,
          weight_kg: weightKg ? Number(weightKg) : null,
          height_cm: heightCm ? Number(heightCm) : null,
          blood_sugar: sugarNum,
          recorded_by: staffId,
        })
        .select("*")
        .single();
      if (error) throw error;
      setVitals((prev) => [data as PatientVitals, ...prev]);
      setBpSystolic("");
      setBpDiastolic("");
      setPulseVal("");
      setTempF("");
      setSpo2("");
      setWeightKg("");
      setHeightCm("");
      setBloodSugar("");
      setShowVitalsForm(false);
      toast.success("Vitals saved to chart");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save vitals");
    } finally {
      setSavingVitals(false);
    }
  }

  async function handleSaveAllergy(e: React.FormEvent) {
    e.preventDefault();
    if (!allergen.trim()) {
      toast.error("Enter allergen name");
      return;
    }
    setSavingAllergy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("patient_allergies")
        .insert({
          patient_id: patient.id,
          allergen: allergen.trim(),
          severity,
          reaction: reaction.trim() || "",
          is_active: true,
          recorded_by: staffId,
        })
        .select("*")
        .single();
      if (error) throw error;
      setAllergies((prev) => [data as PatientAllergy, ...prev]);
      setAllergen("");
      setSeverity("moderate");
      setReaction("");
      setShowAllergyForm(false);
      toast.success("Allergy flagged on patient chart");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record allergy");
    } finally {
      setSavingAllergy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Clean Patient Summary Card */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <RefNoPill refNo={patient.ref_no} />
                <h2 className="text-lg font-bold tracking-tight text-brand-ink">
                  {patient.name}
                </h2>
                <span className="text-xs font-medium text-muted-foreground">
                  {patient.age ? `${patient.age} yrs` : "—"} ·{" "}
                  {patient.gender ? GENDER_LABELS[patient.gender] ?? patient.gender : "—"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {patient.phone || "No phone"}
                </span>
                {patient.address && <span>{patient.address}</span>}
                <span>First registered {formatDate(patient.created_at)}</span>
              </div>

              {activeAllergies.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-orange/40 bg-brand-orange-soft/60 px-3 py-1.5 text-xs text-[#9a2e06]">
                  <AlertTriangle className="h-3.5 w-3.5 text-brand-orange shrink-0" />
                  <span className="font-semibold">Allergy Alert:</span>
                  <span>
                    {activeAllergies.map((a) => `${a.allergen} (${a.severity})`).join(" · ")}
                  </span>
                </div>
              )}

              {latestVitals && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  <span className="font-medium text-brand-teal">Latest Vitals:</span>{" "}
                  {latestVitals.bp_systolic && latestVitals.bp_diastolic
                    ? `BP ${latestVitals.bp_systolic}/${latestVitals.bp_diastolic}`
                    : "BP —"}
                  {latestVitals.pulse ? ` · PR ${latestVitals.pulse}/min` : ""}
                  {latestVitals.temperature ? ` · Temp ${latestVitals.temperature}°F` : ""}
                  {latestVitals.spo2 ? ` · SpO2 ${latestVitals.spo2}%` : ""}
                  {latestVitals.weight_kg ? ` · Wt ${latestVitals.weight_kg} kg` : ""}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button asChild size="sm" variant="outline">
                <Link href={`/print/patient/${patient.ref_no}`}>
                  <FileText className="h-3.5 w-3.5" />
                  Full History PDF
                </Link>
              </Button>
              {latestVisit && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/print/op-sheet/${latestVisit.id}`}>
                    <Printer className="h-3.5 w-3.5" />
                    Latest OP Sheet
                  </Link>
                </Button>
              )}
              {preferredConsultVisit && (
                <Button asChild size="sm">
                  <Link href={`/doctor/consult/${preferredConsultVisit.id}`}>
                    Consult &amp; Write Rx
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Total OP Visits</p>
              <p className="text-xl font-semibold text-brand-ink tabular-nums">
                {visits.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Prescriptions &amp; Meds</p>
              <p className="text-xl font-semibold text-brand-ink tabular-nums">
                {unifiedMedicationHistory.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Lab Reports</p>
              <p className="text-xl font-semibold text-brand-ink tabular-nums">
                {reports.length}
                {labOrders.length > 0 && (
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    ({labOrders.length} orders)
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">IP Admissions</p>
              <p className="text-xl font-semibold text-brand-ink tabular-nums">
                {ipAdmissions.length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 Clear Tabs */}
      <Tabs defaultValue="visits" className="space-y-4">
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto w-max min-w-full sm:w-auto flex-nowrap gap-1 p-1">
            <TabsTrigger value="visits" className="gap-1.5 text-xs">
              <Stethoscope className="h-3.5 w-3.5" />
              Visit-by-Visit History ({visits.length})
            </TabsTrigger>
            <TabsTrigger value="meds" className="gap-1.5 text-xs">
              <Pill className="h-3.5 w-3.5" />
              All Prescriptions &amp; Meds ({unifiedMedicationHistory.length})
            </TabsTrigger>
            <TabsTrigger value="labs" className="gap-1.5 text-xs">
              <FlaskConical className="h-3.5 w-3.5" />
              Lab Reports ({reports.length})
            </TabsTrigger>
            <TabsTrigger value="vitals" className="gap-1.5 text-xs">
              <Activity className="h-3.5 w-3.5" />
              Vitals, Allergies &amp; IP
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. COMPLETE VISIT-BY-VISIT STORY (Combines Visit + Rx + Pharmacy Meds + Lab Reports) */}
        <TabsContent value="visits" className="space-y-3">
          {visits.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No OP visits recorded"
              description="Visits registered at OP reception will appear here."
            />
          ) : (
            visits.map((v, idx) => {
              const linkedRx = rxByVisitId.get(v.id) ?? [];
              const linkedSales = salesByVisitId.get(v.id) ?? [];
              const linkedLabOrders = labOrdersByVisitId.get(v.id) ?? [];
              const linkedReports = linkedLabOrders.flatMap(
                (lo) => reportsByOrderId.get(lo.id) ?? []
              );
              const canEdit = isAdmin || (doctorId !== null && v.doctor_id === doctorId);

              return (
                <Card key={v.id}>
                  <CardHeader className="flex flex-col gap-2 pb-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-brand-ink">
                          Visit {visits.length - idx} · {formatDateTime(v.created_at)}
                        </span>
                        <VisitStatusBadge status={v.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {v.doctors?.name ?? "Doctor"}
                        {v.doctors?.specialization ? ` · ${v.doctors.specialization}` : ""}
                        {` · ${v.visit_number}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/print/op-sheet/${v.id}`}>
                          <Printer className="h-3.5 w-3.5" />
                          OP Sheet
                        </Link>
                      </Button>
                      {canEdit && (
                        <Button asChild size="sm">
                          <Link href={`/doctor/consult/${v.id}`}>
                            Open Visit
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    {v.chief_complaint && (
                      <p className="text-brand-ink">
                        <span className="font-medium text-muted-foreground">Chief Complaint:</span>{" "}
                        {v.chief_complaint}
                      </p>
                    )}

                    {/* Doctor Prescriptions for this visit */}
                    {linkedRx.map((rx) => {
                      const items = [...(rx.prescription_items ?? [])].sort(
                        (a, b) => a.sort_order - b.sort_order
                      );
                      return (
                        <div
                          key={rx.id}
                          className="rounded-lg border border-brand-teal/25 bg-brand-teal-soft/20 p-3.5 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-brand-ink">
                              Doctor Prescription ({rx.rx_number})
                              {rx.diagnosis ? ` — ${rx.diagnosis}` : ""}
                            </span>
                            {rx.follow_up_date && (
                              <span className="text-xs font-medium text-brand-teal">
                                Follow-up: {formatDate(rx.follow_up_date)}
                              </span>
                            )}
                          </div>

                          {rx.clinical_notes && (
                            <p className="text-xs text-muted-foreground">{rx.clinical_notes}</p>
                          )}

                          {items.length > 0 && (
                            <div className="divide-y divide-border rounded-md border border-border bg-background">
                              {items.map((it, mIdx) => (
                                <div
                                  key={it.id}
                                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                                >
                                  <div>
                                    <span className="font-medium text-brand-ink">
                                      {mIdx + 1}. {it.medicine_name}
                                    </span>
                                    {(it.dosage_form || it.strength) && (
                                      <span className="ml-1.5 text-muted-foreground">
                                        {[it.dosage_form, it.strength].filter(Boolean).join(" ")}
                                      </span>
                                    )}
                                  </div>
                                  <span className="font-mono text-brand-ink tabular-nums">
                                    {it.dose_regimen} · {it.timing} · {it.duration_days}d · Qty {it.quantity}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {(rx.lab_advice || rx.advice) && (
                            <div className="space-y-1 text-xs text-muted-foreground">
                              {rx.lab_advice && <p>Lab Advice: {rx.lab_advice}</p>}
                              {rx.advice && <p>Care Advice: {rx.advice}</p>}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Pharmacy Medicines Issued on this visit (shown if no digital Rx or in addition) */}
                    {linkedSales.map((sale) => (
                      <div
                        key={sale.id}
                        className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-brand-ink">
                            Medicines Dispensed at Pharmacy ({sale.sale_number})
                          </span>
                          {sale.bill_id && (
                            <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                              <Link href={`/print/bill/${sale.bill_id}`}>Bill PDF</Link>
                            </Button>
                          )}
                        </div>
                        <div className="divide-y divide-border rounded-md border border-border bg-background">
                          {sale.pharmacy_sale_items.map((it, mIdx) => (
                            <div
                              key={it.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <span className="font-medium text-brand-ink">
                                {mIdx + 1}. {it.medicine_name_snapshot}{" "}
                                <span className="font-normal text-muted-foreground">
                                  {[it.form_snapshot, it.strength_snapshot].filter(Boolean).join(" ")}
                                </span>
                              </span>
                              <span className="font-mono text-brand-ink tabular-nums">
                                Qty {it.quantity} · {formatINR(it.line_total)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    {/* Lab Tests & Completed Reports for this visit */}
                    {(linkedLabOrders.length > 0 || linkedReports.length > 0) && (
                      <div className="rounded-lg border border-border bg-muted/15 p-3 space-y-2">
                        <p className="font-semibold text-brand-ink">Lab Tests &amp; Reports</p>
                        {linkedLabOrders.map((lo) => (
                          <p key={lo.id} className="text-muted-foreground">
                            Order <span className="font-mono text-foreground">{lo.order_number}</span>:{" "}
                            {lo.lab_order_items.map((i) => i.test_name_snapshot).join(", ")} ({lo.status})
                          </p>
                        ))}
                        {linkedReports.map((rep) => (
                          <div key={rep.id} className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="font-medium text-brand-teal">{rep.title}</span>
                            <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                              <Link href={`/print/report/${rep.id}`}>
                                <Printer className="h-3 w-3" /> Report PDF
                              </Link>
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {linkedRx.length === 0 && linkedSales.length === 0 && linkedLabOrders.length === 0 && (
                      <p className="text-muted-foreground">
                        No prescription, medicines, or lab orders recorded on this visit yet.
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}

          {/* Unlinked Pharmacy Dispenses (not tied to any specific visit_id) */}
          {unlinkedSales.length > 0 && (
            <Card>
              <CardHeader className="pb-2.5">
                <CardTitle className="text-sm">
                  Earlier / Direct Pharmacy Medicines ({unlinkedSales.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {unlinkedSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-brand-ink">
                          {sale.sale_number}
                        </span>
                        <span className="ml-2 text-muted-foreground">
                          {formatDateTime(sale.created_at)}
                          {sale.prescribing_doctor ? ` · ${sale.prescribing_doctor}` : ""}
                        </span>
                      </div>
                      {sale.bill_id && (
                        <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                          <Link href={`/print/bill/${sale.bill_id}`}>Bill PDF</Link>
                        </Button>
                      )}
                    </div>
                    <div className="divide-y divide-border rounded-md border border-border bg-background">
                      {sale.pharmacy_sale_items.map((it, idx) => (
                        <div
                          key={it.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                        >
                          <span className="font-medium text-brand-ink">
                            {idx + 1}. {it.medicine_name_snapshot}{" "}
                            <span className="font-normal text-muted-foreground">
                              {[it.form_snapshot, it.strength_snapshot].filter(Boolean).join(" ")}
                            </span>
                          </span>
                          <span className="font-mono text-brand-ink tabular-nums">
                            Qty {it.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* 2. ALL PRESCRIPTIONS & DISPENSED MEDICINES */}
        <TabsContent value="meds" className="space-y-3">
          {unifiedMedicationHistory.length === 0 ? (
            <EmptyState
              icon={Pill}
              title="No prescriptions or medicines found"
              description="Medicines prescribed by a doctor or dispensed by Pharmacy will appear here."
            />
          ) : (
            unifiedMedicationHistory.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={entry.source === "doctor_rx" ? "default" : "outline"}
                          className="text-xs"
                        >
                          {entry.source === "doctor_rx" ? "Doctor Rx" : "Pharmacy Issued"}
                        </Badge>
                        <span className="text-sm font-semibold text-brand-ink">
                          {entry.code}
                          {entry.diagnosis ? ` — ${entry.diagnosis}` : ""}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(entry.date)}
                        {entry.doctorName ? ` · ${entry.doctorName}` : ""}
                        {entry.followUpDate
                          ? ` · Follow-up: ${formatDate(entry.followUpDate)}`
                          : ""}
                      </p>
                    </div>
                    {entry.printHref && entry.printLabel && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={entry.printHref}>
                          <ReceiptText className="h-3.5 w-3.5" />
                          {entry.printLabel}
                        </Link>
                      </Button>
                    )}
                  </div>

                  {entry.items.length > 0 && (
                    <div className="divide-y divide-border rounded-lg border border-border">
                      {entry.items.map((it, idx) => (
                        <div
                          key={it.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-medium text-brand-ink">
                              {idx + 1}. {it.name}
                            </span>
                            {it.meta && (
                              <span className="ml-1.5 text-muted-foreground">{it.meta}</span>
                            )}
                            {it.instructions && (
                              <p className="text-muted-foreground">{it.instructions}</p>
                            )}
                          </div>
                          <span className="font-mono text-brand-ink tabular-nums">
                            {it.regimenLine}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {entry.notes && (
                    <p className="text-xs text-muted-foreground">{entry.notes}</p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* 3. LAB REPORTS & ORDERS */}
        <TabsContent value="labs" className="space-y-4">
          {reports.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No lab reports available"
              description="Completed diagnostic reports and scanned lab slips will appear here."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => {
                const entries = parseStructuredLabResults(rep.structured_results);
                return (
                  <Card key={rep.id}>
                    <CardContent className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-brand-ink">{rep.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(rep.report_date || rep.created_at)}
                            {rep.file_name ? ` · ${rep.file_name}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {rep.signed_url && (
                            <Button asChild size="sm" variant="outline">
                              <a href={rep.signed_url} target="_blank" rel="noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                                Original Scan
                              </a>
                            </Button>
                          )}
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/print/report/${rep.id}`}>
                              <Printer className="h-3.5 w-3.5" />
                              Report PDF
                            </Link>
                          </Button>
                        </div>
                      </div>

                      {entries.length > 0 ? (
                        <div className="overflow-x-auto rounded-lg border border-border">
                          <table className="w-full text-xs">
                            <thead className="bg-muted/50 text-left text-muted-foreground">
                              <tr>
                                <th className="px-3 py-2 font-medium">Parameter</th>
                                <th className="px-3 py-2 font-medium">Result</th>
                                <th className="px-3 py-2 font-medium">Unit</th>
                                <th className="px-3 py-2 font-medium">Reference Range</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {entries.map((p, idx) => (
                                <tr key={`${rep.id}-p-${idx}`}>
                                  <td className="px-3 py-2 font-medium text-brand-ink">
                                    {p.parameter}
                                  </td>
                                  <td
                                    className={cn(
                                      "px-3 py-2 font-semibold tabular-nums",
                                      p.flag === "high" || p.flag === "low" || p.flag === "critical"
                                        ? "text-destructive"
                                        : "text-brand-ink"
                                    )}
                                  >
                                    {p.value}
                                    {p.flag && p.flag !== "normal"
                                      ? ` (${p.flag.toUpperCase()})`
                                      : ""}
                                  </td>
                                  <td className="px-3 py-2 text-muted-foreground">
                                    {p.unit || "—"}
                                  </td>
                                  <td className="px-3 py-2 text-muted-foreground">
                                    {p.reference_range || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {(rep.clinical_summary || rep.notes) && (
                            <p className="border-t border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                              Note: {rep.clinical_summary || rep.notes}
                            </p>
                          )}
                        </div>
                      ) : (
                        (rep.clinical_summary || rep.notes) && (
                          <p className="rounded-md bg-muted/35 p-3 text-xs text-brand-ink whitespace-pre-wrap">
                            {rep.clinical_summary || rep.notes}
                          </p>
                        )
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {labOrders.length > 0 && (
            <Card>
              <CardHeader className="pb-2.5">
                <CardTitle className="text-sm">Lab Orders History ({labOrders.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {labOrders.map((order) => (
                  <div key={order.id} className="p-4 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-brand-ink">
                          {order.order_number}
                        </span>
                        <LabStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.payment_status} />
                      </div>
                      <span className="text-muted-foreground">
                        {formatDateTime(order.created_at)}
                      </span>
                    </div>
                    <p className="text-muted-foreground">
                      {(order.lab_order_items ?? [])
                        .map((it) => `${it.test_code_snapshot ? `${it.test_code_snapshot}: ` : ""}${it.test_name_snapshot}`)
                        .join(", ")}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* 4. VITALS, ALLERGIES, FOLLOW-UPS & IP */}
        <TabsContent value="vitals" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldAlert className="h-4 w-4 text-destructive" />
                  Allergies ({allergies.length})
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAllergyForm((v) => !v)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Flag Allergy
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {showAllergyForm && (
                  <form
                    onSubmit={handleSaveAllergy}
                    className="space-y-2.5 rounded-lg border border-border bg-muted/30 p-3"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <Label className="text-xs">Allergen</Label>
                        <Input
                          value={allergen}
                          onChange={(e) => setAllergen(e.target.value)}
                          placeholder="e.g., Penicillin, Sulfa"
                          required
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Severity</Label>
                        <Select
                          value={severity}
                          onChange={(e) => setSeverity(e.target.value)}
                        >
                          <option value="mild">Mild</option>
                          <option value="moderate">Moderate</option>
                          <option value="severe">Severe</option>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Reaction</Label>
                      <Input
                        value={reaction}
                        onChange={(e) => setReaction(e.target.value)}
                        placeholder="e.g., Skin rash"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowAllergyForm(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" disabled={savingAllergy}>
                        {savingAllergy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Save
                      </Button>
                    </div>
                  </form>
                )}

                {allergies.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No allergies recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {allergies.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-brand-ink">{a.allergen}</p>
                          {a.reaction && (
                            <p className="text-muted-foreground">{a.reaction}</p>
                          )}
                        </div>
                        <Badge
                          variant={a.severity === "severe" ? "destructive" : "orange"}
                          className="text-xs"
                        >
                          {a.severity}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CalendarClock className="h-4 w-4 text-brand-teal" />
                  Follow-ups ({followups.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {followups.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No follow-ups scheduled.</p>
                ) : (
                  <div className="space-y-2">
                    {followups.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-brand-ink">
                            Due {formatDate(f.due_date)}
                          </p>
                          <p className="text-muted-foreground">{f.reason || "Review visit"}</p>
                        </div>
                        <Badge variant="outline" className="text-xs capitalize">
                          {f.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <HeartPulse className="h-4 w-4 text-brand-teal" />
                Vitals Log ({vitals.length})
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowVitalsForm((v) => !v)}
              >
                <Plus className="h-3.5 w-3.5" />
                Record Vitals
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {showVitalsForm && (
                <form
                  onSubmit={handleSaveVitals}
                  className="grid gap-2.5 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-4"
                >
                  <div>
                    <Label className="text-xs">BP Systolic</Label>
                    <Input
                      type="number"
                      value={bpSystolic}
                      onChange={(e) => setBpSystolic(e.target.value)}
                      placeholder="120"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">BP Diastolic</Label>
                    <Input
                      type="number"
                      value={bpDiastolic}
                      onChange={(e) => setBpDiastolic(e.target.value)}
                      placeholder="80"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Pulse (/min)</Label>
                    <Input
                      type="number"
                      value={pulseVal}
                      onChange={(e) => setPulseVal(e.target.value)}
                      placeholder="76"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Temp (°F)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={tempF}
                      onChange={(e) => setTempF(e.target.value)}
                      placeholder="98.6"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">SpO2 (%)</Label>
                    <Input
                      type="number"
                      value={spo2}
                      onChange={(e) => setSpo2(e.target.value)}
                      placeholder="98"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Weight (kg)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="65"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Height (cm)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      placeholder="168"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Blood Sugar (mg/dL)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={bloodSugar}
                      onChange={(e) => setBloodSugar(e.target.value)}
                      placeholder="110"
                    />
                  </div>
                  <div className="sm:col-span-4 flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowVitalsForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={savingVitals}>
                      {savingVitals && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Save Vitals
                    </Button>
                  </div>
                </form>
              )}

              {vitals.length === 0 ? (
                <p className="text-xs text-muted-foreground">No vitals recorded yet.</p>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border">
                  {vitals.map((v) => {
                    const bmi =
                      v.weight_kg && v.height_cm
                        ? calcBmi(v.weight_kg, v.height_cm)
                        : null;
                    return (
                      <div
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-brand-ink tabular-nums">
                          {v.bp_systolic && v.bp_diastolic && (
                            <span className="font-medium">
                              BP {v.bp_systolic}/{v.bp_diastolic}
                            </span>
                          )}
                          {v.pulse && <span>PR {v.pulse}</span>}
                          {v.temperature && <span>Temp {v.temperature}°F</span>}
                          {v.spo2 && <span>SpO2 {v.spo2}%</span>}
                          {v.weight_kg && <span>Wt {v.weight_kg}kg</span>}
                          {bmi && <span>BMI {bmi}</span>}
                          {v.blood_sugar && <span>Sugar {v.blood_sugar} mg/dL</span>}
                        </div>
                        <span className="text-muted-foreground">
                          {formatDateTime(v.recorded_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {ipAdmissions.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <BedDouble className="h-4 w-4 text-brand-teal" />
                  IP Admissions &amp; Discharges ({ipAdmissions.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {ipAdmissions.map((adm) => {
                  const ds = Array.isArray(adm.discharge_summaries)
                    ? adm.discharge_summaries[0]
                    : adm.discharge_summaries;
                  return (
                    <div
                      key={adm.id}
                      className="rounded-lg border border-border p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-brand-ink">
                              {adm.ward_room}
                              {adm.bed_no ? ` · Bed ${adm.bed_no}` : ""}
                            </span>
                            <Badge
                              variant={adm.status === "admitted" ? "orange" : "default"}
                              className="text-xs capitalize"
                            >
                              {adm.status}
                            </Badge>
                          </div>
                          <p className="text-muted-foreground mt-0.5">
                            {adm.doctors?.name ?? "Doctor"} · Admitted{" "}
                            {formatDateTime(adm.admitted_at)}
                            {adm.discharged_at
                              ? ` · Discharged ${formatDateTime(adm.discharged_at)}`
                              : ""}
                          </p>
                        </div>
                        {ds && (
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/print/discharge/${adm.id}`}>
                              <Printer className="h-3.5 w-3.5" />
                              Discharge PDF
                            </Link>
                          </Button>
                        )}
                      </div>

                      {adm.diagnosis && (
                        <p>
                          <span className="text-muted-foreground">Diagnosis:</span>{" "}
                          <span className="text-brand-ink font-medium">{adm.diagnosis}</span>
                        </p>
                      )}

                      {ds && (
                        <div className="rounded-md bg-muted/30 p-2.5 space-y-1">
                          {ds.final_diagnosis && (
                            <p>
                              <span className="text-muted-foreground">Final Dx:</span>{" "}
                              {ds.final_diagnosis}
                            </p>
                          )}
                          {ds.discharge_medications && (
                            <p>
                              <span className="text-muted-foreground">Discharge Meds:</span>{" "}
                              {ds.discharge_medications}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
