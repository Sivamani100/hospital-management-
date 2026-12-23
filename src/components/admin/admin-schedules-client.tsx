"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Doctor, DoctorSchedule } from "@/types/hospital";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export type ScheduleRow = DoctorSchedule & {
  doctors: Pick<Doctor, "id" | "name" | "specialization"> | null;
};

export function AdminSchedulesClient({
  schedules,
  doctors,
  initialDoctorFilter = "all",
  todayCounts = {},
}: {
  schedules: ScheduleRow[];
  doctors: Pick<Doctor, "id" | "name" | "specialization">[];
  initialDoctorFilter?: string;
  todayCounts?: Record<string, number>;
}) {
  const router = useRouter();
  const [doctorFilter, setDoctorFilter] = React.useState(initialDoctorFilter || "all");
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ScheduleRow | null>(null);
  const [doctorId, setDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [dayOfWeek, setDayOfWeek] = React.useState("1");
  const [applyMonSat, setApplyMonSat] = React.useState(false);
  const [startTime, setStartTime] = React.useState("09:00");
  const [endTime, setEndTime] = React.useState("14:00");
  const [maxPatients, setMaxPatients] = React.useState("30");
  const [deleteTarget, setDeleteTarget] = React.useState<ScheduleRow | null>(null);
  const [busy, setBusy] = React.useState(false);

  const visible = schedules.filter((s) => doctorFilter === "all" || s.doctor_id === doctorFilter);

  const openCreate = () => {
    setEditing(null);
    setDoctorId(doctorFilter !== "all" ? doctorFilter : doctors[0]?.id ?? "");
    setDayOfWeek("1");
    setApplyMonSat(false);
    setStartTime("09:00");
    setEndTime("14:00");
    setMaxPatients("30");
    setOpen(true);
  };

  const openEdit = (s: ScheduleRow) => {
    setEditing(s);
    setDoctorId(s.doctor_id);
    setDayOfWeek(String(s.day_of_week));
    setStartTime(s.start_time.slice(0, 5));
    setEndTime(s.end_time.slice(0, 5));
    setMaxPatients(String(s.max_patients));
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorId) return;
    if (startTime >= endTime) {
      toast.error("End time must be after start time");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const payload = {
        doctor_id: doctorId,
        day_of_week: Number(dayOfWeek),
        start_time: startTime,
        end_time: endTime,
        max_patients: Math.max(1, Number(maxPatients) || 30),
      };
      const { error } = editing
        ? await supabase.from("doctor_schedules").update(payload).eq("id", editing.id)
        : applyMonSat
          ? await supabase.from("doctor_schedules").insert(
              [1, 2, 3, 4, 5, 6].map((dow) => ({
                doctor_id: doctorId,
                day_of_week: dow,
                start_time: startTime,
                end_time: endTime,
                max_patients: Math.max(1, Number(maxPatients) || 30),
                is_active: true,
              }))
            )
          : await supabase.from("doctor_schedules").insert({ ...payload, is_active: true });

      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(
        editing
          ? "Schedule slot updated — synced live to OP Timings"
          : applyMonSat
            ? "Added Mon–Sat weekly schedule — live on OP Desk"
            : "Schedule slot added — live on OP Desk"
      );
      setOpen(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (s: ScheduleRow, next: boolean) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("doctor_schedules")
      .update({ is_active: next })
      .eq("id", s.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Slot ${next ? "activated" : "paused"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("doctor_schedules").delete().eq("id", deleteTarget.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Schedule slot deleted");
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className="w-60 bg-card">
            <option value="all">All Doctors ({schedules.length} slots)</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        <Button size="sm" onClick={openCreate} className="w-full sm:w-auto">
          <Plus className="h-3.5 w-3.5" />
          Add Schedule Slot
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="pb-2 border-b border-border">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-teal" />
            Weekly OPD Duty Roster ({visible.length})
          </CardTitle>
        </CardHeader>

        {/* Mobile cards */}
        <div className="divide-y divide-border sm:hidden">
          {visible.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">No schedule slots configured.</p>
          ) : (
            visible.map((s) => (
              <div key={s.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{s.doctors?.name ?? "—"}</p>
                    <p className="text-muted-foreground">{DAYS[s.day_of_week]}</p>
                  </div>
                  <Switch checked={s.is_active} onCheckedChange={(v) => handleToggle(s, v)} />
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="font-mono text-foreground">{s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</span>
                  <Badge variant="outline">Max {s.max_patients}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(s)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" className="text-destructive" onClick={() => setDeleteTarget(s)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead>Day</TableHead>
                <TableHead>Session Time</TableHead>
                <TableHead className="text-right">Max Patients</TableHead>
                <TableHead className="text-center">Active</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                    No schedule slots found. Add a slot to populate the OPD timings board.
                  </TableCell>
                </TableRow>
              ) : (
                visible.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <p className="text-xs font-semibold">{s.doctors?.name ?? "—"}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {s.doctors?.specialization} · {todayCounts[s.doctor_id] ?? 0} visits today
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{DAYS[s.day_of_week]}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums font-medium">{s.max_patients}</TableCell>
                    <TableCell className="text-center">
                      <div className="inline-flex justify-center">
                        <Switch checked={s.is_active} onCheckedChange={(v) => handleToggle(s, v)} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="icon-sm" variant="ghost" onClick={() => openEdit(s)} title="Edit slot">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          className="hover:text-destructive"
                          onClick={() => setDeleteTarget(s)}
                          title="Delete slot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent onClose={() => setOpen(false)}>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Schedule Slot" : "Add Doctor Schedule Slot"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Doctor *</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Day of Week</Label>
                <Select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
                  {DAYS.map((d, i) => (
                    <option key={d} value={String(i)}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Max Patients</Label>
                <Input
                  type="number"
                  min={1}
                  max={300}
                  value={maxPatients}
                  onChange={(e) => setMaxPatients(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
            </div>
            {!editing && (
              <label className="flex items-center gap-2 rounded-md border border-border bg-muted/35 px-3 py-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyMonSat}
                  onChange={(e) => setApplyMonSat(e.target.checked)}
                  className="h-4 w-4 accent-[#17504f]"
                />
                <span>Create this same session for all days <strong>Monday – Saturday</strong></span>
              </label>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Time</Label>
                <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>End Time</Label>
                <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Add Slot"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete schedule slot?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.doctors?.name ?? "doctor"} (${DAYS[deleteTarget.day_of_week]} ${deleteTarget.start_time.slice(0, 5)}–${deleteTarget.end_time.slice(0, 5)}) from OPD duty roster?`
            : ""
        }
        confirmLabel="Delete Slot"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
