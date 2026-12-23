"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  FileText,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RefSearchBox } from "@/components/ref-search-box";
import { RefNoPill } from "@/components/status-badge";
import { BED_STATUS_LABELS, WARD_TYPES } from "@/lib/constants";
import { cn, formatDateTime, formatINR } from "@/lib/utils";
import type {
  Bed,
  DischargeSummary,
  Doctor,
  IpAdmission,
  Patient,
  Ward,
} from "@/types/hospital";

export type WardWithBeds = Ward & { beds: Bed[] };
export type AdmissionFullRow = IpAdmission & {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "phone" | "age" | "gender"> | null;
  doctors: Pick<Doctor, "id" | "name"> | null;
  discharge_summaries?: DischargeSummary | DischargeSummary[] | null;
};

export function AdminIpClient({
  wards,
  admissions,
  doctors,
}: {
  wards: WardWithBeds[];
  admissions: AdmissionFullRow[];
  doctors: Doctor[];
}) {
  const router = useRouter();
  const [admitBed, setAdmitBed] = React.useState<{ bed: Bed; ward: Ward } | null>(null);
  const [patient, setPatient] = React.useState<Patient | null>(null);
  const [doctorId, setDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [diagnosis, setDiagnosis] = React.useState("");
  const [notes, setNotes] = React.useState("");

  // Add Ward / Bed modal
  const [wardOpen, setWardOpen] = React.useState(false);
  const [wardName, setWardName] = React.useState("");
  const [wardType, setWardType] = React.useState("general");
  const [wardFloor, setWardFloor] = React.useState("1st Floor");
  const [wardRate, setWardRate] = React.useState("1000");

  const [addBedWard, setAddBedWard] = React.useState<Ward | null>(null);
  const [newBedCode, setNewBedCode] = React.useState("");

  // Discharge Summary dialog
  const [summaryAdm, setSummaryAdm] = React.useState<AdmissionFullRow | null>(null);
  const [dsChief, setDsChief] = React.useState("");
  const [dsFinal, setDsFinal] = React.useState("");
  const [dsCourse, setDsCourse] = React.useState("");
  const [dsMeds, setDsMeds] = React.useState("");
  const [dsAdvice, setDsAdvice] = React.useState("");
  const [dsFollowUp, setDsFollowUp] = React.useState("");
  const [dsCond, setDsCond] = React.useState("Stable");

  const [busy, setBusy] = React.useState(false);

  const allBeds = wards.flatMap((w) => w.beds);
  const occupiedCount = allBeds.filter((b) => b.status === "occupied").length;
  const availableCount = allBeds.filter((b) => b.status === "available").length;
  const cleaningCount = allBeds.filter((b) => b.status === "cleaning").length;

  const activeByBedId = new Map<string, AdmissionFullRow>();
  for (const a of admissions) {
    if (a.status === "admitted" && a.bed_id) activeByBedId.set(a.bed_id, a);
  }

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!admitBed || !patient) {
      toast.error("Select a patient first");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("admit_patient_to_bed", {
        p_patient_id: patient.id,
        p_bed_id: admitBed.bed.id,
        p_doctor_id: doctorId || undefined,
        p_diagnosis: diagnosis.trim(),
        p_notes: notes.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Admitted ${patient.name} to ${admitBed.bed.bed_code}`);
      setAdmitBed(null);
      setPatient(null);
      setDiagnosis("");
      setNotes("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleBedStatus = async (bedId: string, status: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("beds").update({ status }).eq("id", bedId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Bed marked ${status}`);
    router.refresh();
  };

  const handleDischarge = async (admId: string) => {
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("discharge_ip_patient", {
        p_admission_id: admId,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Patient discharged — bed moved to cleaning");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAddWard = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("wards").insert({
        name: wardName.trim(),
        ward_type: wardType,
        floor: wardFloor.trim(),
        daily_rate: Number(wardRate) || 0,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Ward created");
      setWardOpen(false);
      setWardName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleAddBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addBedWard || !newBedCode.trim()) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("beds").insert({
        ward_id: addBedWard.id,
        bed_code: newBedCode.trim().toUpperCase(),
        status: "available",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Added bed ${newBedCode.trim().toUpperCase()}`);
      setAddBedWard(null);
      setNewBedCode("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const openDischargeSummary = (adm: AdmissionFullRow) => {
    const existing = Array.isArray(adm.discharge_summaries)
      ? adm.discharge_summaries[0]
      : adm.discharge_summaries;
    setSummaryAdm(adm);
    setDsChief(existing?.chief_complaints ?? adm.diagnosis ?? "");
    setDsFinal(existing?.final_diagnosis ?? adm.diagnosis ?? "");
    setDsCourse(existing?.hospital_course ?? "");
    setDsMeds(existing?.discharge_medications ?? "");
    setDsAdvice(existing?.advice_and_diet ?? "");
    setDsFollowUp(existing?.follow_up_date ?? "");
    setDsCond(existing?.condition_at_discharge ?? "Stable");
  };

  const handleSaveSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summaryAdm || !summaryAdm.patients) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("discharge_summaries").upsert(
        {
          admission_id: summaryAdm.id,
          patient_id: summaryAdm.patients.id,
          doctor_id: summaryAdm.doctor_id,
          chief_complaints: dsChief.trim(),
          final_diagnosis: dsFinal.trim(),
          hospital_course: dsCourse.trim(),
          discharge_medications: dsMeds.trim(),
          advice_and_diet: dsAdvice.trim(),
          follow_up_date: dsFollowUp || null,
          condition_at_discharge: dsCond.trim() || "Stable",
        },
        { onConflict: "admission_id" }
      );
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Discharge summary saved — ready to print");
      setSummaryAdm(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Occupancy KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Total Beds</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">{allBeds.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Available</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-teal tabular-nums">{availableCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Occupied</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">{occupiedCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Cleaning / Turnaround</p>
          <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">{cleaningCount}</p>
        </div>
      </div>

      <Tabs defaultValue="matrix">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="matrix">
              <BedDouble className="h-3.5 w-3.5" />
              Live Bed Matrix
            </TabsTrigger>
            <TabsTrigger value="admissions">
              Admissions ({admissions.length})
            </TabsTrigger>
          </TabsList>

          <Button size="sm" variant="outline" onClick={() => setWardOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Ward
          </Button>
        </div>

        <TabsContent value="matrix" className="space-y-4">
          {wards.map((ward) => (
            <Card key={ward.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
                <div>
                  <CardTitle>{ward.name}</CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    {ward.floor} · {formatINR(ward.daily_rate)}/day · {ward.ward_type.replace("_", " ")}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setAddBedWard(ward)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Bed
                </Button>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {ward.beds
                    .slice()
                    .sort((a, b) => a.bed_code.localeCompare(b.bed_code))
                    .map((bed) => {
                      const adm = activeByBedId.get(bed.id);
                      return (
                        <div
                          key={bed.id}
                          className={cn(
                            "flex flex-col justify-between rounded-lg border p-3 text-xs transition-colors min-h-[108px]",
                            bed.status === "available" && "border-brand-teal/25 bg-brand-teal-soft/35",
                            bed.status === "occupied" && "border-brand-orange/35 bg-brand-orange-soft/50",
                            bed.status === "cleaning" && "border-border bg-muted/50",
                            bed.status === "maintenance" && "border-destructive/30 bg-[#fdf0eb]"
                          )}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-mono font-semibold text-foreground">
                              {bed.bed_code}
                            </span>
                            <Badge
                              variant={
                                bed.status === "available"
                                  ? "default"
                                  : bed.status === "occupied"
                                    ? "orange"
                                    : "outline"
                              }
                              className="text-[9px] px-1.5"
                            >
                              {BED_STATUS_LABELS[bed.status]}
                            </Badge>
                          </div>

                          {adm?.patients ? (
                            <div className="my-2">
                              <Link
                                href={`/op/patient/${adm.patients.ref_no}`}
                                className="font-semibold text-foreground hover:text-brand-teal hover:underline truncate block"
                              >
                                {adm.patients.name}
                              </Link>
                              <p className="font-mono text-[10px] text-muted-foreground">
                                #{adm.patients.ref_no}
                              </p>
                            </div>
                          ) : (
                            <p className="my-2 text-[11px] text-muted-foreground">
                              {bed.status === "available" ? "Ready to admit" : "—"}
                            </p>
                          )}

                          <div className="pt-1">
                            {bed.status === "available" && (
                              <Button
                                size="sm"
                                className="h-7 w-full text-[11px]"
                                onClick={() => setAdmitBed({ bed, ward })}
                              >
                                <UserPlus className="h-3 w-3" />
                                Admit
                              </Button>
                            )}
                            {bed.status === "cleaning" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 w-full text-[11px]"
                                onClick={() => handleBedStatus(bed.id, "available")}
                              >
                                <Sparkles className="h-3 w-3" />
                                Mark Clean
                              </Button>
                            )}
                            {bed.status === "occupied" && adm && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 w-full text-[11px]"
                                onClick={() => handleDischarge(adm.id)}
                              >
                                Discharge
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="admissions">
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Ward / Bed</TableHead>
                  <TableHead className="hidden md:table-cell">Doctor</TableHead>
                  <TableHead>Admitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                      No inpatient admissions recorded yet. Click Admit on any available bed.
                    </TableCell>
                  </TableRow>
                ) : (
                  admissions.map((a) => {
                    const hasSummary = Array.isArray(a.discharge_summaries)
                      ? a.discharge_summaries.length > 0
                      : Boolean(a.discharge_summaries);
                    return (
                      <TableRow key={a.id}>
                        <TableCell>
                          {a.patients && (
                            <div className="flex items-center gap-2">
                              <RefNoPill refNo={a.patients.ref_no} />
                              <span className="font-medium text-xs">{a.patients.name}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {a.ward_room} · <span className="font-mono">{a.bed_no}</span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                          {a.doctors?.name ?? "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatDateTime(a.admitted_at)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={a.status === "admitted" ? "orange" : "outline"}>
                            {a.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openDischargeSummary(a)}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Summary
                            </Button>
                            {hasSummary && (
                              <Button asChild size="sm" variant="secondary">
                                <Link href={`/print/discharge/${a.id}`}>
                                  <Printer className="h-3.5 w-3.5" />
                                </Link>
                              </Button>
                            )}
                            {a.status === "admitted" && (
                              <Button
                                size="sm"
                                variant="orange"
                                disabled={busy}
                                onClick={() => handleDischarge(a.id)}
                              >
                                Discharge
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Admit Patient Dialog */}
      <Dialog open={Boolean(admitBed)} onOpenChange={(o) => !o && setAdmitBed(null)}>
        <DialogContent onClose={() => setAdmitBed(null)}>
          <DialogHeader>
            <DialogTitle>
              Admit to {admitBed?.ward.name} — {admitBed?.bed.bed_code}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Patient (Ref No) *</Label>
              {patient ? (
                <div className="flex items-center justify-between rounded-md border border-brand-teal/25 bg-brand-teal-soft px-3 py-2 text-xs">
                  <span className="font-medium">#{patient.ref_no} · {patient.name}</span>
                  <button type="button" onClick={() => setPatient(null)} className="text-brand-teal underline cursor-pointer">
                    Change
                  </button>
                </div>
              ) : (
                <RefSearchBox onSelect={setPatient} placeholder="Search patient Ref No, name, or phone..." />
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Attending Doctor</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Diagnosis / Admission Reason</Label>
              <Input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdmitBed(null)}>Cancel</Button>
              <Button type="submit" disabled={busy || !patient}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Admit Patient
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Ward Dialog */}
      <Dialog open={wardOpen} onOpenChange={setWardOpen}>
        <DialogContent onClose={() => setWardOpen(false)}>
          <DialogHeader><DialogTitle>Create New Ward</DialogTitle></DialogHeader>
          <form onSubmit={handleAddWard} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Ward Name *</Label>
              <Input value={wardName} onChange={(e) => setWardName(e.target.value)} placeholder="e.g. Deluxe Suite Wing" required />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={wardType} onChange={(e) => setWardType(e.target.value)}>
                  {WARD_TYPES.map((w) => (
                    <option key={w.value} value={w.value}>{w.label}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Floor</Label>
                <Input value={wardFloor} onChange={(e) => setWardFloor(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Daily Rate (₹)</Label>
                <Input type="number" min={0} value={wardRate} onChange={(e) => setWardRate(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setWardOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>Create Ward</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Bed Dialog */}
      <Dialog open={Boolean(addBedWard)} onOpenChange={(o) => !o && setAddBedWard(null)}>
        <DialogContent onClose={() => setAddBedWard(null)}>
          <DialogHeader><DialogTitle>Add Bed to {addBedWard?.name}</DialogTitle></DialogHeader>
          <form onSubmit={handleAddBed} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Bed Code *</Label>
              <Input value={newBedCode} onChange={(e) => setNewBedCode(e.target.value)} placeholder="e.g. G-07" className="uppercase font-mono" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddBedWard(null)}>Cancel</Button>
              <Button type="submit" disabled={busy}>Add Bed</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Discharge Summary Editor Dialog */}
      <Dialog open={Boolean(summaryAdm)} onOpenChange={(o) => !o && setSummaryAdm(null)}>
        <DialogContent className="max-w-2xl" onClose={() => setSummaryAdm(null)}>
          <DialogHeader>
            <DialogTitle>
              Discharge Summary — #{summaryAdm?.patients?.ref_no} {summaryAdm?.patients?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSummary} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Chief Complaints</Label>
                <Textarea value={dsChief} onChange={(e) => setDsChief(e.target.value)} className="min-h-[60px]" />
              </div>
              <div className="space-y-1.5">
                <Label>Final Diagnosis</Label>
                <Textarea value={dsFinal} onChange={(e) => setDsFinal(e.target.value)} className="min-h-[60px]" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Course in Hospital / Treatment Given</Label>
              <Textarea value={dsCourse} onChange={(e) => setDsCourse(e.target.value)} className="min-h-[76px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Discharge Medications</Label>
              <Textarea value={dsMeds} onChange={(e) => setDsMeds(e.target.value)} className="min-h-[68px]" />
            </div>
            <div className="space-y-1.5">
              <Label>Advice, Diet &amp; Red Flags</Label>
              <Textarea value={dsAdvice} onChange={(e) => setDsAdvice(e.target.value)} className="min-h-[60px]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Condition at Discharge</Label>
                <Input value={dsCond} onChange={(e) => setDsCond(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Follow-up Date</Label>
                <Input type="date" value={dsFollowUp} onChange={(e) => setDsFollowUp(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSummaryAdm(null)}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Summary
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
