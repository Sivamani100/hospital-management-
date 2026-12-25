"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarOff, Clock, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DAYS_OF_WEEK } from "@/lib/constants";
import { cn, formatDate } from "@/lib/utils";
import type { Doctor, DoctorSchedule } from "@/types/hospital";

export function DoctorSchedulesClient({
  doctor,
  schedules,
  leaves,
  todayDow,
  todayStr,
}: {
  doctor: Doctor | null;
  schedules: DoctorSchedule[];
  leaves: { id: string; leave_date: string; reason: string; created_at: string }[];
  todayDow: number;
  todayStr: string;
}) {
  const router = useRouter();
  const [leaveDate, setLeaveDate] = React.useState(todayStr);
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleRequestLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor) return;
    if (!leaveDate) {
      toast.error("Select a leave date");
      return;
    }
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("doctor_leaves").insert({
        doctor_id: doctor.id,
        leave_date: leaveDate,
        reason: reason.trim() || "Personal / Medical Conference",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Leave logged for ${formatDate(leaveDate)}`);
      setReason("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] items-start">
      <Card>
        <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-brand-teal" />
              Weekly OPD Roster
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {doctor?.name ?? "Doctor"} · Max Daily MR Limit: {doctor?.max_daily_tokens ?? 40}
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            Today: {DAYS_OF_WEEK[todayDow] ?? ""}
          </Badge>
        </CardHeader>
        <CardContent className="p-4 space-y-2.5">
          {DAYS_OF_WEEK.map((dayName, dow) => {
            const daySlots = schedules.filter((s) => s.day_of_week === dow && s.is_active);
            const isToday = dow === todayDow;
            return (
              <div
                key={dayName}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs",
                  isToday
                    ? "border-brand-teal/40 bg-brand-teal-soft/50"
                    : "border-border bg-card"
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground w-24">{dayName}</span>
                  {isToday && (
                    <Badge className="bg-brand-teal text-white text-[10px] px-1.5 py-0">
                      Today
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {daySlots.length === 0 ? (
                    <span className="text-muted-foreground">Off / No OPD session</span>
                  ) : (
                    daySlots.map((slot) => (
                      <Badge key={slot.id} variant="outline" className="font-mono text-[11px] bg-background">
                        {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)} (max {slot.max_patients})
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarOff className="h-4 w-4 text-brand-orange" />
            Mark Doctor Leave
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Alerts OP Reception automatically so walk-ins are not booked while you are away.
          </p>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <form onSubmit={handleRequestLeave} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="leave-date">Leave Date</Label>
              <Input
                id="leave-date"
                type="date"
                min={todayStr}
                value={leaveDate}
                onChange={(e) => setLeaveDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="leave-reason">Reason / Coverage Note</Label>
              <Input
                id="leave-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Conference / Out of station"
              />
            </div>
            <Button type="submit" size="sm" disabled={submitting} className="w-full">
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Save Leave Date
            </Button>
          </form>

          <div className="border-t border-border pt-3 space-y-2">
            <p className="text-xs font-semibold text-foreground">
              Upcoming &amp; Past Leaves ({leaves.length})
            </p>
            {leaves.length === 0 ? (
              <p className="text-xs text-muted-foreground">No leave dates recorded.</p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {leaves.map((lv) => (
                  <div
                    key={lv.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/25 px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-semibold text-foreground">
                      {formatDate(lv.leave_date)}
                    </span>
                    <span className="text-muted-foreground truncate">
                      {lv.reason || "Leave"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
