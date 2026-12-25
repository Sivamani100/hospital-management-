"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  Edit3,
  FileText,
  Loader2,
  Printer,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/empty-state";
import { RefNoPill } from "@/components/status-badge";
import { cn, formatDateTime, GENDER_LABELS } from "@/lib/utils";
import type { DischargeSummary, IpAdmission, Patient } from "@/types/hospital";

export interface DoctorIpAdmissionRow extends IpAdmission {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "age" | "gender" | "phone"> | null;
  discharge_summaries: DischargeSummary | DischargeSummary[] | null;
}

export function DoctorIpClient({
  doctorId,
  admissions,
}: {
  doctorId: string;
  admissions: DoctorIpAdmissionRow[];
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<"admitted" | "discharged" | "all">("admitted");
  const [editingAdm, setEditingAdm] = React.useState<DoctorIpAdmissionRow | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [chiefComplaints, setChiefComplaints] = React.useState("");
  const [finalDiagnosis, setFinalDiagnosis] = React.useState("");
  const [hospitalCourse, setHospitalCourse] = React.useState("");
  const [proceduresDone, setProceduresDone] = React.useState("");
  const [dischargeMeds, setDischargeMeds] = React.useState("");
  const [adviceDiet, setAdviceDiet] = React.useState("");
  const [condition, setCondition] = React.useState("Stable");
  const [followUpDate, setFollowUpDate] = React.useState("");

  const getSummary = (adm: DoctorIpAdmissionRow): DischargeSummary | null =>
    Array.isArray(adm.discharge_summaries)
      ? adm.discharge_summaries[0] ?? null
      : adm.discharge_summaries;

  const openDischargeEditor = (adm: DoctorIpAdmissionRow) => {
    const s = getSummary(adm);
    setEditingAdm(adm);
    setChiefComplaints(s?.chief_complaints || adm.diagnosis || "");
    setFinalDiagnosis(s?.final_diagnosis || adm.diagnosis || "");
    setHospitalCourse(s?.hospital_course || "");
    setProceduresDone(s?.procedures_done || "");
    setDischargeMeds(s?.discharge_medications || "");
    setAdviceDiet(s?.advice_and_diet || "");
    setCondition(s?.condition_at_discharge || "Stable");
    setFollowUpDate(s?.follow_up_date || "");
  };

  const handleSaveDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdm || !editingAdm.patients) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const existing = getSummary(editingAdm);
      const payload = {
        admission_id: editingAdm.id,
        patient_id: editingAdm.patients.id,
        doctor_id: doctorId,
        chief_complaints: chiefComplaints.trim(),
        final_diagnosis: finalDiagnosis.trim(),
        hospital_course: hospitalCourse.trim(),
        procedures_done: proceduresDone.trim(),
        discharge_medications: dischargeMeds.trim(),
        advice_and_diet: adviceDiet.trim(),
        condition_at_discharge: condition.trim() || "Stable",
        follow_up_date: followUpDate || null,
      };

      const { error } = existing
        ? await supabase
            .from("discharge_summaries")
            .update(payload)
            .eq("id", existing.id)
        : await supabase.from("discharge_summaries").insert(payload);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Discharge summary saved — ready for PDF printing");
      setEditingAdm(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const filtered = admissions.filter((a) => {
    if (filter === "all") return true;
    return a.status === filter;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(["admitted", "discharged", "all"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize border cursor-pointer",
                filter === st
                  ? "bg-brand-teal text-white border-brand-teal"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {st} ({admissions.filter((a) => (st === "all" ? true : a.status === st)).length})
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No IP admissions in this view"
          description="Inpatients admitted under your supervision appear here for daily rounds & discharge notes."
        />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {filtered.map((adm) => {
            const summary = getSummary(adm);
            return (
              <Card key={adm.id} className="hover:border-brand-teal/40 transition-colors">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {adm.patients && <RefNoPill refNo={adm.patients.ref_no} />}
                        <span className="text-base font-semibold text-foreground">
                          {adm.patients?.name ?? "Patient"}
                        </span>
                        <Badge variant={adm.status === "admitted" ? "orange" : "default"} className="capitalize text-[11px]">
                          {adm.status}
                        </Badge>
                      </div>
                      {adm.patients && (
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {GENDER_LABELS[adm.patients.gender] ?? adm.patients.gender} · {adm.patients.age} yrs · {adm.patients.phone}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                      {adm.ward_room} · {adm.bed_no}
                    </Badge>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/25 p-3 space-y-1 text-xs">
                    <p className="text-muted-foreground tabular-nums">
                      Admitted: <strong className="text-foreground">{formatDateTime(adm.admitted_at)}</strong>
                    </p>
                    <p className="text-foreground font-medium">
                      Diagnosis: {summary?.final_diagnosis || adm.diagnosis || "Observation"}
                    </p>
                    {summary?.condition_at_discharge && (
                      <p className="text-[11px] text-brand-teal">
                        Summary Status: {summary.condition_at_discharge}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {adm.patients && (
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/print/patient/${adm.patients.ref_no}`}>
                            <FileText className="h-3.5 w-3.5" />
                            Case Dossier
                          </Link>
                        </Button>
                      )}
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/print/discharge/${adm.id}`}>
                          <Printer className="h-3.5 w-3.5" />
                          Discharge PDF
                        </Link>
                      </Button>
                    </div>
                    <Button size="sm" onClick={() => openDischargeEditor(adm)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      {summary ? "Edit Summary" : "Write Summary"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(editingAdm)} onOpenChange={(o) => !o && setEditingAdm(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" onClose={() => setEditingAdm(null)}>
          <DialogHeader>
            <DialogTitle>Clinical Rounds &amp; Discharge Summary</DialogTitle>
            <DialogDescription>
              {editingAdm?.patients ? `#${editingAdm.patients.ref_no} · ${editingAdm.patients.name}` : ""} ·{" "}
              {editingAdm?.ward_room} ({editingAdm?.bed_no})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveDischarge} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Final Diagnosis *</Label>
                <Input value={finalDiagnosis} onChange={(e) => setFinalDiagnosis(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label>Condition at Discharge</Label>
                <Input value={condition} onChange={(e) => setCondition(e.target.value)} placeholder="Stable / Improved" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Chief Complaints</Label>
              <Textarea value={chiefComplaints} onChange={(e) => setChiefComplaints(e.target.value)} className="min-h-[54px]" />
            </div>
            <div className="space-y-1">
              <Label>Hospital Course &amp; Treatment</Label>
              <Textarea value={hospitalCourse} onChange={(e) => setHospitalCourse(e.target.value)} className="min-h-[75px]" placeholder="Daily clinical progress, IV fluids/antibiotics, procedures..." />
            </div>
            <div className="space-y-1">
              <Label>Procedures Done (optional)</Label>
              <Input value={proceduresDone} onChange={(e) => setProceduresDone(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Discharge Medications</Label>
              <Textarea value={dischargeMeds} onChange={(e) => setDischargeMeds(e.target.value)} className="min-h-[70px]" placeholder="1. Tab Augmentin 625mg 1-0-1 x 5 days..." />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Advice &amp; Diet</Label>
                <Textarea value={adviceDiet} onChange={(e) => setAdviceDiet(e.target.value)} className="min-h-[54px]" />
              </div>
              <div className="space-y-1">
                <Label>Follow-Up Date</Label>
                <Input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingAdm(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Summary
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
