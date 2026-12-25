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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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

  // Simple Quick-Admit state
  const [admitOpen, setAdmitOpen] = React.useState(false);
  const [selectedBedId, setSelectedBedId] = React.useState("");
  const [patient, setPatient] = React.useState<Patient | null>(null);
  const [doctorId, setDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [reason, setReason] = React.useState("");
  const [admFilter, setAdmFilter] = React.useState<"admitted" | "all">("admitted");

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
  const [dischargeTarget, setDischargeTarget] = React.useState<AdmissionFullRow | null>(null);
  const [dsChief, setDsChief] = React.useState("");
  const [dsFinal, setDsFinal] = React.useState("");
  const [dsCourse, setDsCourse] = React.useState("");
  const [dsMeds, setDsMeds] = React.useState("");
  const [dsAdvice, setDsAdvice] = React.useState("");
  const [dsFollowUp, setDsFollowUp] = React.useState("");
  const [dsCond, setDsCond] = React.useState("Stable");

  const [busy, setBusy] = React.useState(false);

  const allBeds = wards.flatMap((w) => w.beds.map((b) => ({ bed: b, ward: w })));
  const availableBeds = allBeds.filter((x) => x.bed.status === "available");
  const occupiedCount = allBeds.filter((x) => x.bed.status === "occupied").length;
  const availableCount = availableBeds.length;
  const cleaningCount = allBeds.filter((x) => x.bed.status === "cleaning").length;

  const activeByBedId = new Map<string, AdmissionFullRow>();
  for (const a of admissions) {
    if (a.status === "admitted" && a.bed_id) activeByBedId.set(a.bed_id, a);
  }

  const visibleAdmissions = admissions.filter((a) =>
    admFilter === "admitted" ? a.status === "admitted" : true
  );

  const openQuickAdmit = (presetBedId?: string) => {
    setPatient(null);
    setDoctorId(doctors[0]?.id ?? "");
    setReason("");
    setSelectedBedId(presetBedId || availableBeds[0]?.bed.id || "");
    setAdmitOpen(true);
  };

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) {
      toast.error("Select a patient first");
      return;
    }
    if (!selectedBedId) {
      toast.error("Select an available bed");
      return;
    }
    if (!reason.trim()) {
      toast.error("Enter admission reason");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("admit_patient_to_bed", {
        p_patient_id: patient.id,
        p_bed_id: selectedBedId,
        p_doctor_id: doctorId || undefined,
        p_diagnosis: reason.trim(),
        p_notes: "",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Admitted ${patient.name}`);
      setAdmitOpen(false);
      setPatient(null);
      setReason("");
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
      setWardType("general");
      setWardFloor("1st Floor");
      setWardRate("1000");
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
    <div className="space-y-5">
      {/* Compact Header Summary + Single Clear Primary Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-3 gap-2.5 sm:flex sm:items-center sm:gap-3 text-xs">
          <div className="rounded-lg border border-border bg-card px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">Admitted</span>
            <span className="text-lg font-semibold text-brand-orange tabular-nums">{occupiedCount}</span>
          </div>
          <div className="rounded-lg border border-border bg-card px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">Available</span>
            <span className="text-lg font-semibold text-brand-teal dark:text-[#7ad1d0] tabular-nums">{availableCount}</span>
          </div>
          <div className="rounded-lg border border-border bg-card px-3.5 py-2.5">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">Cleaning</span>
            <span className="text-lg font-semibold text-foreground tabular-nums">{cleaningCount}</span>
          </div>
        </div>

        <Button
          size="lg"
          disabled={availableCount === 0}
          onClick={() => openQuickAdmit()}
          className="w-full sm:w-auto"
        >
          <UserPlus className="h-4 w-4" />
          Admit Patient
        </Button>
      </div>

      {/* Primary View = Simple Inpatients List (Patient, Doctor, Bed, Reason) */}
      <Tabs defaultValue="patients">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <TabsList>
            <TabsTrigger value="patients">
              Inpatients ({admissions.filter((a) => a.status === "admitted").length})
            </TabsTrigger>
            <TabsTrigger value="beds">
              <BedDouble className="h-3.5 w-3.5" />
              Beds &amp; Wards ({allBeds.length})
            </TabsTrigger>
          </TabsList>

          <Button size="sm" variant="outline" onClick={() => setWardOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Ward
          </Button>
        </div>

        <TabsContent value="patients" className="space-y-3">
          <div className="inline-flex rounded-lg border border-border bg-muted/50 p-1 text-xs">
            <button
              type="button"
              onClick={() => setAdmFilter("admitted")}
              className={cn(
                "rounded-md px-3 py-1.5 font-medium cursor-pointer",
                admFilter === "admitted"
                  ? "bg-card text-foreground border border-border/80"
                  : "text-muted-foreground"
              )}
            >
              Currently Admitted ({admissions.filter((a) => a.status === "admitted").length})
            </button>
            <button
              type="button"
              onClick={() => setAdmFilter("all")}
              className={cn(
                "rounded-md px-3 py-1.5 font-medium cursor-pointer",
                admFilter === "all"
                  ? "bg-card text-foreground border border-border/80"
                  : "text-muted-foreground"
              )}
            >
              All History ({admissions.length})
            </button>
          </div>

          <Card className="overflow-hidden">
            {visibleAdmissions.length === 0 ? (
              <CardContent className="p-10 text-center space-y-2">
                <p className="text-sm font-medium">No patients currently admitted</p>
                <p className="text-xs text-muted-foreground">Tap Admit Patient to assign a patient, doctor, bed, and reason.</p>
              </CardContent>
            ) : (
              <>
                {/* Mobile Native Cards */}
                <ul className="divide-y divide-border sm:hidden">
                  {visibleAdmissions.map((a) => {
                    const hasSummary = Array.isArray(a.discharge_summaries)
                      ? a.discharge_summaries.length > 0
                      : Boolean(a.discharge_summaries);
                    return (
                      <li key={a.id} className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            {a.patients && (
                              <div className="flex items-center gap-2">
                                <RefNoPill refNo={a.patients.ref_no} />
                                <Link href={`/admin/patients/${a.patients.ref_no}`} className="font-semibold text-sm text-foreground truncate">
                                  {a.patients.name}
                                </Link>
                              </div>
                            )}
                            <p className="mt-1 text-muted-foreground">
                              {a.doctors?.name ?? "—"} · {a.ward_room} ({a.bed_no})
                            </p>
                          </div>
                          <Badge variant={a.status === "admitted" ? "orange" : "outline"} className="shrink-0 capitalize">
                            {a.status}
                          </Badge>
                        </div>
                        <p className="rounded-md bg-muted/45 px-2.5 py-1.5 text-xs text-foreground">
                          <span className="text-muted-foreground font-medium">Reason: </span>
                          {a.diagnosis || "—"}
                        </p>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" className="flex-1" onClick={() => openDischargeSummary(a)}>
                            <FileText className="h-3.5 w-3.5" /> Summary
                          </Button>
                          {hasSummary && (
                            <Button asChild size="sm" variant="secondary">
                              <Link href={`/print/discharge/${a.id}`}><Printer className="h-3.5 w-3.5" /></Link>
                            </Button>
                          )}
                          {a.status === "admitted" && (
                            <Button size="sm" variant="orange" className="flex-1" disabled={busy} onClick={() => setDischargeTarget(a)}>
                              Discharge
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Desktop Table (clean 6 columns) */}
                <div className="hidden sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Patient</TableHead>
                        <TableHead>Doctor</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Ward / Bed</TableHead>
                        <TableHead>Admitted</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleAdmissions.map((a) => {
                        const hasSummary = Array.isArray(a.discharge_summaries)
                          ? a.discharge_summaries.length > 0
                          : Boolean(a.discharge_summaries);
                        return (
                          <TableRow key={a.id}>
                            <TableCell>
                              {a.patients && (
                                <Link href={`/admin/patients/${a.patients.ref_no}`} className="flex items-center gap-2 hover:text-brand-teal">
                                  <RefNoPill refNo={a.patients.ref_no} />
                                  <span className="font-medium text-xs">{a.patients.name}</span>
                                </Link>
                              )}
                            </TableCell>
                            <TableCell className="text-xs">{a.doctors?.name ?? "—"}</TableCell>
                            <TableCell className="text-xs text-foreground max-w-[240px] truncate" title={a.diagnosis ?? ""}>
                              {a.diagnosis || "—"}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {a.ward_room} · <span className="font-mono font-semibold">{a.bed_no}</span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                              {formatDateTime(a.admitted_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button size="sm" variant="outline" onClick={() => openDischargeSummary(a)}>
                                  <FileText className="h-3.5 w-3.5" />
                                  Summary
                                </Button>
                                {hasSummary && (
                                  <Button asChild size="sm" variant="secondary" title="Print summary">
                                    <Link href={`/print/discharge/${a.id}`}>
                                      <Printer className="h-3.5 w-3.5" />
                                    </Link>
                                  </Button>
                                )}
                                {a.status === "admitted" ? (
                                  <Button size="sm" variant="orange" disabled={busy} onClick={() => setDischargeTarget(a)}>
                                    Discharge
                                  </Button>
                                ) : (
                                  <Badge variant="outline" className="capitalize">{a.status}</Badge>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </Card>
        </TabsContent>

        {/* Secondary Tab: Beds & Wards Management */}
        <TabsContent value="beds" className="space-y-4">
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
                            "flex flex-col justify-between rounded-lg border p-3 text-xs min-h-[104px]",
                            bed.status === "available" && "border-brand-teal/25 bg-brand-teal-soft/35",
                            bed.status === "occupied" && "border-brand-orange/35 bg-brand-orange-soft/50",
                            bed.status === "cleaning" && "border-border bg-muted/50",
                            bed.status === "maintenance" && "border-destructive/30 bg-[#fdf0eb] dark:bg-[#3a180d]"
                          )}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-mono font-semibold text-foreground">{bed.bed_code}</span>
                            <Badge
                              variant={bed.status === "available" ? "default" : bed.status === "occupied" ? "orange" : "outline"}
                              className="text-[9px] px-1.5"
                            >
                              {BED_STATUS_LABELS[bed.status]}
                            </Badge>
                          </div>

                          {adm?.patients ? (
                            <div className="my-2">
                              <Link
                                href={`/admin/patients/${adm.patients.ref_no}`}
                                className="font-semibold text-foreground hover:text-brand-teal hover:underline truncate block"
                              >
                                {adm.patients.name}
                              </Link>
                              <p className="text-[10px] text-muted-foreground truncate">
                                {adm.diagnosis || `#${adm.patients.ref_no}`}
                              </p>
                            </div>
                          ) : (
                            <p className="my-2 text-[11px] text-muted-foreground">
                              {bed.status === "available" ? "Ready" : "—"}
                            </p>
                          )}

                          {bed.status === "available" && (
                            <Button size="sm" className="h-8 sm:h-7 w-full text-[11px]" onClick={() => openQuickAdmit(bed.id)}>
                              Admit
                            </Button>
                          )}
                          {bed.status === "cleaning" && (
                            <Button size="sm" variant="outline" className="h-8 sm:h-7 w-full text-[11px]" onClick={() => handleBedStatus(bed.id, "available")}>
                              <Sparkles className="h-3 w-3" /> Mark Clean
                            </Button>
                          )}
                          {bed.status === "occupied" && adm && (
                            <Button size="sm" variant="outline" className="h-8 sm:h-7 w-full text-[11px]" onClick={() => setDischargeTarget(adm)}>
                              Discharge
                            </Button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Simplified 4-field Quick Admit Sheet / Modal */}
      <Dialog open={admitOpen} onOpenChange={setAdmitOpen}>
        <DialogContent onClose={() => setAdmitOpen(false)}>
          <DialogHeader>
            <DialogTitle>Admit Patient</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdmit} className="space-y-4">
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
              <Label>Attending Doctor *</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Available Bed *</Label>
              <Select value={selectedBedId} onChange={(e) => setSelectedBedId(e.target.value)} required>
                {availableBeds.length === 0 ? (
                  <option value="">No beds available</option>
                ) : (
                  availableBeds.map(({ bed, ward }) => (
                    <option key={bed.id} value={bed.id}>
                      {bed.bed_code} — {ward.name} ({formatINR(ward.daily_rate)}/day)
                    </option>
                  ))
                )}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Reason for Admission *</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Fever observation, Chest pain, Post-op care"
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdmitOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy || !patient || !selectedBedId}>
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
                <Label>Rate (₹)</Label>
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
        <DialogContent className="sm:max-w-2xl" onClose={() => setSummaryAdm(null)}>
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

      <ConfirmDialog
        open={Boolean(dischargeTarget)}
        onOpenChange={(o) => !o && setDischargeTarget(null)}
        title="Discharge inpatient?"
        description={
          dischargeTarget
            ? `Mark ${dischargeTarget.patients?.name ?? "patient"} (${dischargeTarget.ward_room} · ${dischargeTarget.bed_no}) as discharged and move the bed to cleaning?`
            : ""
        }
        confirmLabel="Confirm Discharge"
        destructive
        onConfirm={async () => {
          if (dischargeTarget) await handleDischarge(dischargeTarget.id);
        }}
      />
    </div>
  );
}
