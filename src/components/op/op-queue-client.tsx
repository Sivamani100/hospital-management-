"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  ListOrdered,
  Loader2,
  ShieldAlert,
  Tv,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RefNoPill, VisitStatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { cn, formatTime } from "@/lib/utils";
import type { PatientAllergy, PatientVitals } from "@/types/hospital";

export interface QueueVisitRow {
  id: string;
  visit_number: string;
  token_no: number | null;
  status: string;
  chief_complaint: string | null;
  created_at: string;
  doctor_id: string;
  patient_id: string;
  patients: { ref_no: string; name: string; age: number; gender: string; phone: string } | null;
  doctors: { name: string; specialization: string } | null;
}

export function OpQueueClient({
  visits,
  doctors,
  initialDoctorFilter = "all",
  latestVitalsByPatient = {},
  allergiesByPatient = {},
}: {
  visits: QueueVisitRow[];
  doctors: { id: string; name: string }[];
  initialDoctorFilter?: string;
  latestVitalsByPatient?: Record<string, PatientVitals>;
  allergiesByPatient?: Record<string, PatientAllergy[]>;
}) {
  const router = useRouter();
  const [doctorFilter, setDoctorFilter] = React.useState(initialDoctorFilter || "all");
  const [mobileStatus, setMobileStatus] = React.useState<
    "all" | "registered" | "lab_ordered" | "reports_ready" | "completed"
  >("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  // Vitals modal per queued patient
  const [vitalsTarget, setVitalsTarget] = React.useState<QueueVisitRow | null>(null);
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

  // Allergy modal per queued patient
  const [allergyTarget, setAllergyTarget] = React.useState<QueueVisitRow | null>(null);
  const [algName, setAlgName] = React.useState("");
  const [algType, setAlgType] = React.useState<"drug" | "food" | "environmental" | "other">("drug");
  const [algSev, setAlgSev] = React.useState<"mild" | "moderate" | "severe">("moderate");
  const [algReaction, setAlgReaction] = React.useState("");
  const [savingAlg, setSavingAlg] = React.useState(false);

  React.useEffect(() => {
    const supabase = createClient();
    const ch = supabase
      .channel("op-token-queue-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "patient_vitals" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "patient_allergies" }, () => router.refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [router]);

  const filtered = visits.filter((v) => doctorFilter === "all" || v.doctor_id === doctorFilter);
  const waiting = filtered.filter((v) => v.status === "registered");
  const atLab = filtered.filter((v) => v.status === "lab_ordered");
  const reportsReady = filtered.filter((v) => v.status === "reports_ready");
  const done = filtered.filter((v) => v.status === "completed");
  const mobileFiltered =
    mobileStatus === "all" ? filtered : filtered.filter((v) => v.status === mobileStatus);

  const updateStatus = async (visitId: string, nextStatus: string) => {
    setBusyId(visitId);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("visits").update({ status: nextStatus }).eq("id", visitId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Queue updated to ${nextStatus.replace("_", " ")}`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vitalsTarget) return;
    setSavingVitals(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("patient_vitals").insert({
        patient_id: vitalsTarget.patient_id,
        visit_id: vitalsTarget.id,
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
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Vitals saved for ${vitalsTarget.patients?.name ?? "patient"}`);
      setVitalsTarget(null);
      setVSys("");
      setVDia("");
      setVPulse("");
      setVTemp("");
      setVSpo2("");
      setVWeight("");
      setVHeight("");
      setVSugar("");
      setVNotes("");
      router.refresh();
    } finally {
      setSavingVitals(false);
    }
  };

  const handleSaveAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allergyTarget || !algName.trim()) return;
    setSavingAlg(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("patient_allergies").insert({
        patient_id: allergyTarget.patient_id,
        allergen: algName.trim(),
        allergy_type: algType,
        severity: algSev,
        reaction: algReaction.trim(),
        is_active: true,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Allergy saved for ${allergyTarget.patients?.name ?? "patient"}`);
      setAllergyTarget(null);
      setAlgName("");
      setAlgReaction("");
      router.refresh();
    } finally {
      setSavingAlg(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* ===================== MOBILE NATIVE OP QUEUE (< 1024px) ===================== */}
      <div className="lg:hidden space-y-4 pb-6">
        {/* Curved Teal Header with Underlined Status Tabs */}
        <div className="-mx-3 -mt-4 sm:-mx-4 sm:-mt-5 bg-[#17504f] text-white px-4 pt-2 pb-0 rounded-b-[30px] shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3.5">
            <div>
              <p className="text-[12px] font-medium text-white/75 uppercase tracking-wider">
                Live Counter
              </p>
              <h2 className="text-[20px] font-bold tracking-tight leading-tight">
                Today&apos;s OP Queue ({filtered.length})
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/display/tokens"
                className="inline-flex h-9 items-center gap-1 rounded-full bg-white/15 border border-white/25 px-3 text-xs font-semibold text-white"
              >
                <Tv className="h-3.5 w-3.5" />
                TV
              </Link>
              <Link
                href="/op/new"
                className="inline-flex h-9 items-center gap-1 rounded-full bg-brand-orange px-3.5 text-xs font-semibold text-white shadow-xs"
              >
                + New OP
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar text-[11px] font-semibold tracking-wide">
            {([
              { id: "all" as const, label: `ALL (${filtered.length})` },
              { id: "registered" as const, label: `WAITING (${waiting.length})` },
              { id: "lab_ordered" as const, label: `LAB (${atLab.length})` },
              { id: "reports_ready" as const, label: `READY (${reportsReady.length})` },
              { id: "completed" as const, label: `DONE (${done.length})` },
            ]).map((tab) => {
              const active = mobileStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileStatus(tab.id)}
                  className={cn(
                    "shrink-0 pb-2.5 border-b-2 transition-colors cursor-pointer",
                    active
                      ? "border-white text-white"
                      : "border-transparent text-white/70 hover:text-white"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Doctor Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() => setDoctorFilter("all")}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold border cursor-pointer transition-colors",
              doctorFilter === "all"
                ? "border-[#17504f] bg-[#17504f] text-white"
                : "border-border bg-card text-foreground"
            )}
          >
            All Doctors ({visits.length})
          </button>
          {doctors.map((d) => {
            const cnt = visits.filter((v) => v.doctor_id === d.id).length;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDoctorFilter(d.id)}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold border cursor-pointer transition-colors",
                  doctorFilter === d.id
                    ? "border-[#17504f] bg-[#17504f] text-white"
                    : "border-border bg-card text-foreground"
                )}
              >
                {d.name} ({cnt})
              </button>
            );
          })}
        </div>

        {/* Mobile Queue Cards */}
        {mobileFiltered.length === 0 ? (
          <EmptyState
            icon={ListOrdered}
            title="No patients in this view"
            description="Switch filter or register a new OP visit."
            action={
              <Button asChild size="sm" className="rounded-full">
                <Link href="/op/new">New Patient</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {mobileFiltered.map((v) => {
              const vit = latestVitalsByPatient[v.patient_id];
              const algs = allergiesByPatient[v.patient_id] ?? [];
              return (
                <div
                  key={v.id}
                  className={cn(
                    "rounded-[22px] border bg-card p-4 shadow-2xs space-y-3",
                    v.status === "reports_ready" ? "border-[#17504f]/50" : "border-border"
                  )}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-10 min-w-[3.25rem] px-2 shrink-0 items-center justify-center rounded-xl bg-brand-orange-soft border border-brand-orange/30 font-mono text-xs font-bold text-[#b53a07] tabular-nums">
                        {v.token_no ? `MR-${v.token_no}` : "—"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold text-foreground">
                          {v.patients?.name ?? "—"}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          {v.patients && (
                            <RefNoPill refNo={v.patients.ref_no} className="text-[10px] px-1.5 py-0 rounded-full" />
                          )}
                          {v.patients && (
                            <span className="text-[11px] text-muted-foreground">
                              {v.patients.gender}/{v.patients.age}
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            · {formatTime(v.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <VisitStatusBadge status={v.status} />
                  </div>

                  <div className="rounded-xl bg-muted/40 px-3 py-2 text-xs space-y-1">
                    <p className="font-semibold text-foreground">{v.doctors?.name ?? "—"}</p>
                    {v.chief_complaint && (
                      <p className="text-muted-foreground truncate">C/O: {v.chief_complaint}</p>
                    )}
                    {vit && (
                      <p className="text-[11px] text-[#17504f] dark:text-[#7ad1d0] font-medium tabular-nums">
                        Vitals:{" "}
                        {vit.bp_systolic && vit.bp_diastolic ? `BP ${vit.bp_systolic}/${vit.bp_diastolic}` : "BP —"}
                        {vit.temperature ? ` · ${vit.temperature}°F` : ""}
                        {vit.spo2 ? ` · SpO2 ${vit.spo2}%` : ""}
                        {vit.weight_kg ? ` · ${vit.weight_kg}kg` : ""}
                      </p>
                    )}
                    {algs.length > 0 && (
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-destructive">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        Allergy: {algs.map((a) => a.allergen).join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVitalsTarget(v)}
                      className="inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground cursor-pointer"
                    >
                      <Activity className="h-3.5 w-3.5 text-[#17504f]" />
                      Vitals
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllergyTarget(v)}
                      className="inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground cursor-pointer"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-brand-orange" />
                      Allergy
                    </button>
                    {v.patients && (
                      <Link
                        href={`/op/patient/${v.patients.ref_no}`}
                        className="inline-flex h-10 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground"
                      >
                        Profile
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <Link
                      href={`/print/op-sheet/${v.id}`}
                      className="inline-flex h-10 items-center gap-1 rounded-full bg-muted px-3 text-xs font-semibold text-foreground"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Sheet
                    </Link>
                    {v.status !== "completed" && (
                      <button
                        type="button"
                        disabled={busyId === v.id}
                        onClick={() => updateStatus(v.id, "completed")}
                        className="ml-auto inline-flex h-10 items-center gap-1 rounded-full bg-[#17504f] px-3.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                      >
                        {busyId === v.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Done
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================== DESKTOP LAYOUT (>= 1024px) UNTOUCHED ===================== */}
      <div className="hidden lg:block space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">Waiting</p>
          <p className="mt-1 text-2xl font-semibold text-brand-orange tabular-nums">{waiting.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">At Lab</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{atLab.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">Reports Ready</p>
          <p className="mt-1 text-2xl font-semibold text-brand-teal tabular-nums">{reportsReady.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">Completed</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{done.length}</p>
        </div>
      </div>

      {/* Doctor Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDoctorFilter("all")}
          className={cn(
            "rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer",
            doctorFilter === "all"
              ? "border-brand-teal bg-brand-teal text-white"
              : "border-border bg-card text-muted-foreground hover:bg-muted"
          )}
        >
          All Doctors ({visits.length})
        </button>
        {doctors.map((d) => {
          const cnt = visits.filter((v) => v.doctor_id === d.id).length;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setDoctorFilter(d.id)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer",
                doctorFilter === d.id
                  ? "border-brand-teal bg-brand-teal text-white"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              {d.name} ({cnt})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListOrdered}
          title="No MR numbers issued today"
          description="Register a new patient or check in an appointment to start today's queue."
          action={
            <Button asChild size="sm">
              <Link href="/op/new">New Patient</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => {
            const vit = latestVitalsByPatient[v.patient_id];
            const algs = allergiesByPatient[v.patient_id] ?? [];
            return (
              <Card key={v.id} className={v.status === "reports_ready" ? "border-brand-teal/50" : ""}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-10 min-w-[3.25rem] px-1.5 shrink-0 items-center justify-center rounded-md bg-brand-orange-soft border border-brand-orange/30 font-mono text-xs font-bold text-[#b53a07] tabular-nums">
                        {v.token_no ? `MR-${v.token_no}` : "—"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{v.patients?.name ?? "—"}</p>
                        <div className="flex items-center gap-1.5">
                          {v.patients && <RefNoPill refNo={v.patients.ref_no} className="text-[10px] px-1.5 py-0" />}
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {formatTime(v.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <VisitStatusBadge status={v.status} />
                  </div>

                  <div className="text-xs text-muted-foreground space-y-1">
                    <p className="font-medium text-foreground">{v.doctors?.name ?? "—"}</p>
                    {v.chief_complaint && <p className="truncate">C/O: {v.chief_complaint}</p>}
                    {vit && (
                      <p className="text-[11px] text-brand-teal font-medium tabular-nums">
                        Vitals:{" "}
                        {vit.bp_systolic && vit.bp_diastolic ? `BP ${vit.bp_systolic}/${vit.bp_diastolic}` : "BP —"}
                        {vit.temperature ? ` · ${vit.temperature}°F` : ""}
                        {vit.spo2 ? ` · SpO2 ${vit.spo2}%` : ""}
                        {vit.weight_kg ? ` · ${vit.weight_kg}kg` : ""}
                      </p>
                    )}
                    {algs.length > 0 && (
                      <p className="flex items-center gap-1 text-[11px] font-medium text-destructive">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        Allergy: {algs.map((a) => a.allergen).join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setVitalsTarget(v)}
                      className="h-7 px-2 text-xs"
                    >
                      <Activity className="h-3 w-3 text-brand-teal" /> Vitals
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setAllergyTarget(v)}
                      className="h-7 px-2 text-xs"
                    >
                      <ShieldAlert className="h-3 w-3 text-brand-orange" /> Allergy
                    </Button>
                    {v.patients && (
                      <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                        <Link href={`/op/patient/${v.patients.ref_no}`}>
                          Profile <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
                      <Link href={`/print/op-sheet/${v.id}`}>
                        <FileText className="h-3 w-3" /> Sheet
                      </Link>
                    </Button>
                    {v.status !== "completed" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === v.id}
                        onClick={() => updateStatus(v.id, "completed")}
                        className="ml-auto h-7 px-2 text-xs"
                      >
                        {busyId === v.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        Done
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      </div>

      {/* Record Vitals Dialog */}
      <Dialog open={Boolean(vitalsTarget)} onOpenChange={(o) => !o && setVitalsTarget(null)}>
        <DialogContent onClose={() => setVitalsTarget(null)}>
          <DialogHeader>
            <DialogTitle>Record Patient Vitals</DialogTitle>
            <DialogDescription>
              {vitalsTarget?.patients?.name} (#{vitalsTarget?.patients?.ref_no})
            </DialogDescription>
          </DialogHeader>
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
            <div className="space-y-1">
              <Label>Notes</Label>
              <Input value={vNotes} onChange={(e) => setVNotes(e.target.value)} placeholder="Optional nurse / reception notes" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVitalsTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={savingVitals}>
                {savingVitals && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Vitals
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Flag Allergy Dialog */}
      <Dialog open={Boolean(allergyTarget)} onOpenChange={(o) => !o && setAllergyTarget(null)}>
        <DialogContent onClose={() => setAllergyTarget(null)}>
          <DialogHeader>
            <DialogTitle>Record Patient Allergy</DialogTitle>
            <DialogDescription>
              {allergyTarget?.patients?.name} (#{allergyTarget?.patients?.ref_no})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveAllergy} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Allergen *</Label>
              <Input
                value={algName}
                onChange={(e) => setAlgName(e.target.value)}
                placeholder="e.g. Penicillin, Sulfa drugs, Peanuts"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={algType} onChange={(e) => setAlgType(e.target.value as typeof algType)}>
                  <option value="drug">Drug</option>
                  <option value="food">Food</option>
                  <option value="environmental">Environmental</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Severity</Label>
                <Select value={algSev} onChange={(e) => setAlgSev(e.target.value as typeof algSev)}>
                  <option value="mild">Mild</option>
                  <option value="moderate">Moderate</option>
                  <option value="severe">Severe</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reaction</Label>
              <Input
                value={algReaction}
                onChange={(e) => setAlgReaction(e.target.value)}
                placeholder="e.g. Rash, breathing difficulty"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAllergyTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={savingAlg}>
                {savingAlg && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Allergy
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
