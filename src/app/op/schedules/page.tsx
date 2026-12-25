import Link from "next/link";
import { CalendarClock, Clock, ListOrdered, UserPlus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DAYS_OF_WEEK } from "@/lib/constants";
import { formatINR, getISTDateStr, getISTDayOfWeek } from "@/lib/utils";
import type { Doctor, DoctorSchedule } from "@/types/hospital";

export const dynamic = "force-dynamic";

async function loadOpSchedules() {
  const supabase = await createClient();
  const now = new Date();
  const todayDow = getISTDayOfWeek(now);
  const todayStr = getISTDateStr(now);

  const [docsRes, schRes, visitsRes, apptsRes] = await Promise.all([
    supabase.from("doctors").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
    supabase.from("doctor_schedules").select("*").eq("is_active", true).order("day_of_week", { ascending: true }),
    supabase.from("visits").select("doctor_id").eq("visit_date", todayStr),
    supabase.from("appointments").select("doctor_id").eq("scheduled_date", todayStr).eq("status", "scheduled"),
  ]);

  const visitCounts: Record<string, number> = {};
  for (const v of visitsRes.data ?? []) {
    visitCounts[v.doctor_id] = (visitCounts[v.doctor_id] ?? 0) + 1;
  }
  const apptCounts: Record<string, number> = {};
  for (const a of apptsRes.data ?? []) {
    apptCounts[a.doctor_id] = (apptCounts[a.doctor_id] ?? 0) + 1;
  }

  return {
    todayDow,
    docs: (docsRes.data ?? []) as Doctor[],
    schedules: (schRes.data ?? []) as DoctorSchedule[],
    visitCounts,
    apptCounts,
  };
}

export default async function OpSchedulesPage() {
  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const { todayDow, docs, schedules, visitCounts, apptCounts } = await loadOpSchedules();

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Doctor OPD Availability & Timings"
      actions={
        <Button asChild size="sm">
          <Link href="/op/appointments">
            <CalendarClock className="h-3.5 w-3.5" />
            All Appointments
          </Link>
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Live roster synced from Administrator schedules ({DAYS_OF_WEEK[todayDow]} highlighted). Click any action below to register a walk-in, book a slot, or open that doctor&apos;s MR queue.
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          {docs.map((doc) => {
            const rows = schedules.filter((s) => s.doctor_id === doc.id);
            const todaySlots = rows.filter((s) => s.day_of_week === todayDow);
            const onDutyToday = todaySlots.length > 0;
            const todayCap = todaySlots.reduce((sum, s) => sum + s.max_patients, 0) || doc.max_daily_tokens || 30;
            const bookedToday = visitCounts[doc.id] ?? 0;
            const apptsToday = apptCounts[doc.id] ?? 0;
            const pct = Math.min(100, Math.round((bookedToday / todayCap) * 100));

            return (
              <Card key={doc.id} className="overflow-hidden">
                <CardHeader className="pb-3 border-b border-border flex flex-row items-start justify-between gap-3 space-y-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{doc.name}</CardTitle>
                      <Badge variant={onDutyToday ? "solid" : "outline"} className="text-[10px]">
                        {onDutyToday ? "On Duty Today" : "Off Duty Today"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{doc.qualifications || doc.specialization}</p>
                    {doc.registration_no && (
                      <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                        Reg: {doc.registration_no} {doc.phone ? `· ${doc.phone}` : ""}
                      </p>
                    )}
                  </div>
                  <Badge variant="default" className="tabular-nums font-semibold shrink-0">{formatINR(doc.consultation_fee)}</Badge>
                </CardHeader>

                <CardContent className="p-4 space-y-4">
                  {/* Live Today Capacity Bar */}
                  <div className="rounded-md border border-border bg-muted/30 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">Today&apos;s OP Capacity ({DAYS_OF_WEEK[todayDow]})</span>
                      <span className="font-mono font-semibold tabular-nums text-brand-teal">
                        {bookedToday} / {todayCap} MR slots
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-border overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${pct >= 85 ? "bg-brand-orange" : "bg-brand-teal"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {apptsToday} scheduled appointment{apptsToday === 1 ? "" : "s"} awaiting check-in
                    </p>
                  </div>

                  {/* Weekly Slots Grid */}
                  {rows.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No schedule slots configured yet. Ask Administrator to publish timings in /admin/schedules.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {rows.map((s) => {
                        const isToday = s.day_of_week === todayDow;
                        return (
                          <div
                            key={s.id}
                            className={`rounded-md border p-2.5 text-xs ${
                              isToday
                                ? "border-brand-teal/50 bg-brand-teal-soft/50"
                                : "border-border bg-muted/30"
                            }`}
                          >
                            <p className="font-semibold text-foreground flex items-center justify-between">
                              {DAYS_OF_WEEK[s.day_of_week]}
                              {isToday && <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                              <Clock className="h-3 w-3" /> {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                            </p>
                            <p className="text-[10px] text-brand-teal mt-0.5 tabular-nums">Max {s.max_patients} MR slots</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Connected Actions */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                    <Button asChild size="sm" className="flex-1 min-w-[110px]">
                      <Link href={`/op/new?doctorId=${doc.id}`}>
                        <UserPlus className="h-3.5 w-3.5" /> Walk-In
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="flex-1 min-w-[120px]">
                      <Link href={`/op/appointments?doctorId=${doc.id}&book=1`}>
                        <CalendarClock className="h-3.5 w-3.5" /> Book Slot
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline" className="flex-1 min-w-[100px]">
                      <Link href={`/op/queue?doctorId=${doc.id}`}>
                        <ListOrdered className="h-3.5 w-3.5" /> Queue ({bookedToday})
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
