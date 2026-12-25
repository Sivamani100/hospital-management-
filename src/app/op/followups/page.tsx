import Link from "next/link";
import { CalendarClock, FileCheck2, Phone } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/shared/kpi-card";
import { RefNoPill } from "@/components/status-badge";
import { formatDate, formatDateTime, getISTDateStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function loadFollowups() {
  const supabase = await createClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const todayStr = getISTDateStr();

  const [readyLabsRes, upcomingApptsRes] = await Promise.all([
    supabase
      .from("lab_orders")
      .select("id, order_number, completed_at, patients(ref_no, name, phone)")
      .eq("status", "completed")
      .gte("completed_at", sevenDaysAgo)
      .order("completed_at", { ascending: false })
      .limit(30),
    supabase
      .from("appointments")
      .select("id, walk_in_name, walk_in_phone, scheduled_date, scheduled_time, status, doctors(name), patients(ref_no, name, phone)")
      .gte("scheduled_date", todayStr)
      .eq("status", "scheduled")
      .order("scheduled_date", { ascending: true })
      .order("scheduled_time", { ascending: true })
      .limit(30),
  ]);

  return {
    readyLabs: (readyLabsRes.data ?? []) as unknown as {
      id: string;
      order_number: string;
      completed_at: string;
      patients: { ref_no: string; name: string; phone: string } | null;
    }[],
    upcomingAppts: (upcomingApptsRes.data ?? []) as unknown as {
      id: string;
      walk_in_name: string;
      walk_in_phone: string;
      scheduled_date: string;
      scheduled_time: string;
      doctors: { name: string } | null;
      patients: { ref_no: string; name: string; phone: string } | null;
    }[],
  };
}

export default async function OpFollowupsPage() {
  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const { readyLabs, upcomingAppts } = await loadFollowups();

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Follow-Ups & Ready Reports">
      {/* ===================== MOBILE NATIVE FOLLOW-UPS (< 1024px) ===================== */}
      <div className="lg:hidden space-y-4 pb-6">
        <div className="-mx-3 -mt-4 sm:-mx-4 sm:-mt-5 bg-[#17504f] text-white px-4 pt-2 pb-5 rounded-b-[30px] shadow-sm space-y-3">
          <div>
            <p className="text-[12px] font-medium text-white/75 uppercase tracking-wider">
              Patient Continuity
            </p>
            <h2 className="text-[20px] font-bold tracking-tight leading-tight">Follow-Ups &amp; Ready Reports</h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/12 px-3.5 py-2.5">
              <p className="text-[10px] font-medium text-white/75 uppercase">Ready Labs (7d)</p>
              <p className="text-xl font-bold tabular-nums">{readyLabs.length}</p>
            </div>
            <div className="rounded-2xl bg-white/12 px-3.5 py-2.5">
              <p className="text-[10px] font-medium text-white/75 uppercase">Upcoming Appts</p>
              <p className="text-xl font-bold tabular-nums">{upcomingAppts.length}</p>
            </div>
          </div>
        </div>

        <section className="space-y-2">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Completed Lab Orders ({readyLabs.length})
          </p>
          <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border shadow-2xs">
            {readyLabs.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No completed lab orders in the past 7 days.
              </p>
            ) : (
              readyLabs.map((o) => (
                <div key={o.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {o.patients && <RefNoPill refNo={o.patients.ref_no} className="rounded-full text-[10px]" />}
                        <span className="text-sm font-bold truncate">{o.patients?.name ?? "Patient"}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {o.order_number} · {formatDateTime(o.completed_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {o.patients?.phone && (
                      <Button asChild size="sm" variant="outline" className="h-9 rounded-full">
                        <a href={`tel:${o.patients.phone}`}><Phone className="h-3.5 w-3.5" /> Call</a>
                      </Button>
                    )}
                    {o.patients && (
                      <Button asChild size="sm" className="h-9 rounded-full flex-1 bg-[#17504f] hover:bg-[#134241]">
                        <Link href={`/op/patient/${o.patients.ref_no}`}>Open &amp; Print</Link>
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-2">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Scheduled Follow-Ups ({upcomingAppts.length})
          </p>
          <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border shadow-2xs">
            {upcomingAppts.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No upcoming scheduled appointments.
              </p>
            ) : (
              upcomingAppts.map((a) => {
                const name = a.patients?.name || a.walk_in_name || "Patient";
                const phone = a.patients?.phone || a.walk_in_phone || "";
                return (
                  <div key={a.id} className="p-4 space-y-2.5">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {a.patients && <RefNoPill refNo={a.patients.ref_no} className="rounded-full text-[10px]" />}
                        <span className="text-sm font-bold">{name}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {formatDate(a.scheduled_date)} · {String(a.scheduled_time).slice(0, 5)} · {a.doctors?.name ?? "Doctor"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {phone && (
                        <Button asChild size="sm" variant="outline" className="h-9 rounded-full">
                          <a href={`tel:${phone}`}><Phone className="h-3.5 w-3.5" /> Call</a>
                        </Button>
                      )}
                      <Button asChild size="sm" variant="outline" className="h-9 rounded-full flex-1">
                        <Link href="/op/appointments">Manage Appointment</Link>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* ===================== DESKTOP LAYOUT (>= 1024px) UNTOUCHED ===================== */}
      <div className="hidden lg:block space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-2 max-w-xl">
          <KpiCard label="Ready Lab Reports (7d)" value={readyLabs.length} tone="teal" icon={FileCheck2} />
          <KpiCard label="Upcoming Appointments" value={upcomingAppts.length} tone="orange" icon={CalendarClock} />
        </div>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-brand-teal" />
              Completed Lab Orders Ready for Review &amp; Print ({readyLabs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-border">
            {readyLabs.length === 0 ? (
              <p className="p-8 text-center text-xs text-muted-foreground">No completed lab orders in the past 7 days.</p>
            ) : (
              readyLabs.map((o) => (
                <div key={o.id} className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {o.patients && <RefNoPill refNo={o.patients.ref_no} />}
                      <span className="text-sm font-semibold">{o.patients?.name ?? "Patient"}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">{o.order_number}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Completed {formatDateTime(o.completed_at)} {o.patients?.phone ? `· ${o.patients.phone}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {o.patients?.phone && (
                      <Button asChild size="sm" variant="outline">
                        <a href={`tel:${o.patients.phone}`}><Phone className="h-3.5 w-3.5" /> Call</a>
                      </Button>
                    )}
                    {o.patients && (
                      <Button asChild size="sm">
                        <Link href={`/op/patient/${o.patients.ref_no}`}>Open &amp; Print</Link>
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-brand-orange" />
              Scheduled Follow-Up Appointments ({upcomingAppts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-border">
            {upcomingAppts.length === 0 ? (
              <p className="p-8 text-center text-xs text-muted-foreground">No upcoming scheduled appointments.</p>
            ) : (
              upcomingAppts.map((a) => {
                const name = a.patients?.name || a.walk_in_name || "Patient";
                const phone = a.patients?.phone || a.walk_in_phone || "";
                return (
                <div key={a.id} className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {a.patients && <RefNoPill refNo={a.patients.ref_no} />}
                      <p className="text-sm font-semibold">{name}</p>
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(a.scheduled_date)} · {String(a.scheduled_time).slice(0, 5)} · {a.doctors?.name ?? "Doctor"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {phone && (
                      <Button asChild size="sm" variant="outline">
                        <a href={`tel:${phone}`}><Phone className="h-3.5 w-3.5" /> Call</a>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline">
                      <Link href="/op/appointments">Manage</Link>
                    </Button>
                  </div>
                </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
