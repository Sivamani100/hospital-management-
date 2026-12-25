"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CheckCircle2,
  Loader2,
  Plus,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import { EmptyState } from "@/components/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDate, formatINR, getISTDateStr } from "@/lib/utils";
import type { Appointment, Doctor, Patient } from "@/types/hospital";

export type AppointmentRow = Appointment & {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "phone"> | null;
  doctors: Pick<Doctor, "id" | "name" | "consultation_fee"> | null;
};

export function AppointmentsClient({
  appointments,
  doctors,
  initialDoctorId,
  autoOpenBook = false,
}: {
  appointments: AppointmentRow[];
  doctors: Doctor[];
  initialDoctorId?: string;
  autoOpenBook?: boolean;
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<"scheduled" | "all">("scheduled");
  const [open, setOpen] = React.useState(autoOpenBook);
  const [patient, setPatient] = React.useState<Patient | null>(null);
  const [walkName, setWalkName] = React.useState("");
  const [walkPhone, setWalkPhone] = React.useState("");
  const [doctorId, setDoctorId] = React.useState(
    initialDoctorId && doctors.some((d) => d.id === initialDoctorId)
      ? initialDoctorId
      : doctors[0]?.id ?? ""
  );
  const [date, setDate] = React.useState(getISTDateStr());
  const [time, setTime] = React.useState("10:00");
  const [reason, setReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [checkInTarget, setCheckInTarget] = React.useState<AppointmentRow | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<AppointmentRow | null>(null);
  const [checkInMethod, setCheckInMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [checkInStatus, setCheckInStatus] = React.useState<"paid" | "pending">("paid");

  const visible = appointments.filter((a) =>
    filter === "all" ? true : a.status === "scheduled"
  );

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient && (!walkName.trim() || !walkPhone.trim())) {
      toast.error("Select an existing patient or enter walk-in name and phone");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("appointments").insert({
        patient_id: patient?.id ?? null,
        walk_in_name: patient ? patient.name : walkName.trim(),
        walk_in_phone: patient ? patient.phone : walkPhone.trim(),
        doctor_id: doctorId,
        scheduled_date: date,
        scheduled_time: time,
        reason: reason.trim(),
        status: "scheduled",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Appointment booked");
      setOpen(false);
      setPatient(null);
      setWalkName("");
      setWalkPhone("");
      setReason("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCheckIn = async (id: string, method: "cash" | "upi" | "card", status: "paid" | "pending") => {
    setBusyId(id);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("check_in_appointment", {
        p_appointment_id: id,
        p_payment_method: method,
        p_payment_status: status,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      const res = data as unknown as { patient: { ref_no: string }; visit: { token_no: number } };
      toast.success(`Checked in #${res.patient.ref_no} — MR No #MR-${res.visit.token_no}`);
      setCheckInTarget(null);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id: string) => {
    setBusyId(id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Appointment cancelled");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* ===================== MOBILE NATIVE APPOINTMENTS (< 1024px) ===================== */}
      <div className="lg:hidden space-y-4 pb-6">
        <div className="-mx-3 -mt-4 sm:-mx-4 sm:-mt-5 bg-[#17504f] text-white px-4 pt-2 pb-0 rounded-b-[30px] shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-3.5">
            <div>
              <p className="text-[12px] font-medium text-white/75 uppercase tracking-wider">
                OP Scheduling
              </p>
              <h2 className="text-[20px] font-bold tracking-tight leading-tight">
                Appointments ({visible.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-brand-orange px-3.5 text-xs font-semibold text-white shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Book
            </button>
          </div>

          <div className="flex items-center gap-5 text-[11px] font-semibold tracking-wide">
            {(["scheduled", "all"] as const).map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                    active ? "border-white text-white" : "border-transparent text-white/70"
                  }`}
                >
                  {f === "scheduled" ? "UPCOMING / SCHEDULED" : "ALL HISTORY"}
                </button>
              );
            })}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6">
            <EmptyState
              icon={CalendarClock}
              title="No appointments scheduled"
              description="Book follow-up consultations or advance slots and check patients in with 1 click."
              action={
                <Button size="sm" onClick={() => setOpen(true)} className="rounded-full">
                  <Plus className="h-3.5 w-3.5" />
                  Book Appointment
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {a.patients ? (
                        <>
                          <RefNoPill refNo={a.patients.ref_no} className="rounded-full text-[10px]" />
                          <Link
                            href={`/op/patient/${a.patients.ref_no}`}
                            className="font-bold text-sm text-foreground hover:text-[#17504f]"
                          >
                            {a.patients.name}
                          </Link>
                        </>
                      ) : (
                        <span className="font-bold text-sm text-foreground">{a.walk_in_name}</span>
                      )}
                    </div>
                    {!a.patients && a.walk_in_phone && (
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        New · {a.walk_in_phone}
                      </p>
                    )}
                    <p className="text-muted-foreground tabular-nums">
                      {formatDate(a.scheduled_date)} · {a.scheduled_time.slice(0, 5)} ·{" "}
                      <span className="font-semibold text-foreground">{a.doctors?.name ?? "—"}</span>
                      {a.doctors ? ` (${formatINR(a.doctors.consultation_fee)})` : ""}
                    </p>
                    {a.reason && (
                      <p className="text-muted-foreground truncate">Reason: {a.reason}</p>
                    )}
                  </div>
                  <Badge
                    variant={
                      a.status === "checked_in" || a.status === "completed"
                        ? "default"
                        : a.status === "scheduled"
                          ? "orange"
                          : "outline"
                    }
                    className="capitalize rounded-full shrink-0"
                  >
                    {a.status.replace("_", " ")}
                  </Badge>
                </div>

                {a.status === "scheduled" && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      className="flex-1 h-10 rounded-full bg-[#17504f] hover:bg-[#134241]"
                      disabled={busyId === a.id}
                      onClick={() => setCheckInTarget(a)}
                    >
                      {busyId === a.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      Check In
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-10 rounded-full px-4 text-destructive"
                      disabled={busyId === a.id}
                      onClick={() => setCancelTarget(a)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===================== DESKTOP LAYOUT (>= 1024px) UNTOUCHED ===================== */}
      <div className="hidden lg:block space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-muted/60 p-1">
          {(["scheduled", "all"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                filter === f
                  ? "bg-card text-foreground border border-border/80"
                  : "text-muted-foreground hover:text-foreground border border-transparent"
              }`}
            >
              {f === "scheduled" ? "Upcoming / Scheduled" : "All History"}
            </button>
          ))}
        </div>

        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Book Appointment
        </Button>
      </div>

      <Card className="overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CalendarClock}
              title="No appointments scheduled"
              description="Book follow-up consultations or advance slots and check patients in with 1 click."
              action={
                <Button size="sm" onClick={() => setOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Book Appointment
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile Cards (<640px) */}
            <ul className="divide-y divide-border sm:hidden">
              {visible.map((a) => (
                <li key={a.id} className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-foreground">
                        {a.patients ? a.patients.name : a.walk_in_name}
                      </p>
                      <p className="text-muted-foreground tabular-nums">
                        {formatDate(a.scheduled_date)} · {a.scheduled_time.slice(0, 5)} · {a.doctors?.name ?? "—"}
                      </p>
                    </div>
                    <Badge variant={a.status === "checked_in" || a.status === "completed" ? "default" : a.status === "scheduled" ? "orange" : "outline"} className="capitalize shrink-0">
                      {a.status.replace("_", " ")}
                    </Badge>
                  </div>
                  {a.status === "scheduled" && (
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" disabled={busyId === a.id} onClick={() => setCheckInTarget(a)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Check In
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive" disabled={busyId === a.id} onClick={() => setCancelTarget(a)}>
                        <XCircle className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date / Time</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead className="hidden md:table-cell">Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="text-xs tabular-nums">
                    <p className="font-semibold text-foreground">{formatDate(a.scheduled_date)}</p>
                    <p className="text-muted-foreground">{a.scheduled_time.slice(0, 5)}</p>
                  </TableCell>
                  <TableCell>
                    {a.patients ? (
                      <div className="flex items-center gap-2">
                        <RefNoPill refNo={a.patients.ref_no} />
                        <Link
                          href={`/op/patient/${a.patients.ref_no}`}
                          className="font-medium text-sm hover:text-brand-teal hover:underline"
                        >
                          {a.patients.name}
                        </Link>
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-sm">{a.walk_in_name}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          New · {a.walk_in_phone}
                        </p>
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    <p className="font-medium">{a.doctors?.name ?? "—"}</p>
                    <p className="text-muted-foreground tabular-nums">
                      {a.doctors ? formatINR(a.doctors.consultation_fee) : ""}
                    </p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {a.reason || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        a.status === "checked_in" || a.status === "completed"
                          ? "default"
                          : a.status === "scheduled"
                            ? "orange"
                            : "outline"
                      }
                      className="capitalize"
                    >
                      {a.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {a.status === "scheduled" && (
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          disabled={busyId === a.id}
                          onClick={() => setCheckInTarget(a)}
                        >
                          {busyId === a.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Check In
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-muted-foreground hover:text-destructive"
                          disabled={busyId === a.id}
                          onClick={() => setCancelTarget(a)}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            </div>
          </>
        )}
      </Card>
      </div>

      {/* Check-In Payment Dialog */}
      <Dialog open={Boolean(checkInTarget)} onOpenChange={(o) => !o && setCheckInTarget(null)}>
        <DialogContent onClose={() => setCheckInTarget(null)}>
          <DialogHeader>
            <DialogTitle>Check In — {checkInTarget?.patients?.name ?? checkInTarget?.walk_in_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-xs">
            <p className="text-muted-foreground">
              Generates today&apos;s OP MR number and Fee Bill ({checkInTarget?.doctors ? formatINR(checkInTarget.doctors.consultation_fee) : "—"}) for {checkInTarget?.doctors?.name}.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Payment Status</Label>
                <Select value={checkInStatus} onChange={(e) => setCheckInStatus(e.target.value as "paid" | "pending")}>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select value={checkInMethod} disabled={checkInStatus === "pending"} onChange={(e) => setCheckInMethod(e.target.value as "cash" | "upi" | "card")}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCheckInTarget(null)}>Cancel</Button>
            <Button
              type="button"
              disabled={busyId !== null}
              onClick={() => checkInTarget && handleCheckIn(checkInTarget.id, checkInMethod, checkInStatus)}
            >
              {busyId !== null && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Check In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Book Appointment Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent onClose={() => setOpen(false)}>
          <DialogHeader>
            <DialogTitle>Book Appointment / Follow-up</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleBook} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Existing Patient (optional)</Label>
              {patient ? (
                <div className="flex items-center justify-between rounded-md border border-brand-teal/25 bg-brand-teal-soft px-3 py-2 text-xs">
                  <span className="font-medium">
                    #{patient.ref_no} · {patient.name}
                  </span>
                  <button
                    type="button"
                    className="text-brand-teal underline cursor-pointer"
                    onClick={() => setPatient(null)}
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <RefSearchBox
                  placeholder="Search existing patient or fill walk-in below..."
                  onSelect={(p) => setPatient(p)}
                />
              )}
            </div>

            {!patient && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Walk-in Name *</Label>
                  <Input value={walkName} onChange={(e) => setWalkName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone *</Label>
                  <Input value={walkPhone} onChange={(e) => setWalkPhone(e.target.value)} />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Doctor *</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({formatINR(d.consultation_fee)})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Time *</Label>
                <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Reason / Follow-up Notes</Label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Report review" />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Appointment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        title="Cancel scheduled appointment?"
        description={
          cancelTarget
            ? `Cancel appointment for ${cancelTarget.patients?.name ?? cancelTarget.walk_in_name} on ${formatDate(cancelTarget.scheduled_date)}?`
            : ""
        }
        confirmLabel="Cancel Appointment"
        destructive
        onConfirm={async () => {
          if (cancelTarget) await handleCancel(cancelTarget.id);
        }}
      />
    </div>
  );
}
