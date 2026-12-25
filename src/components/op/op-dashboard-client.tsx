"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock,
  FileCheck2,
  FlaskConical,
  Printer,
  UserPlus,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RefSearchBox } from "@/components/ref-search-box";
import { EmptyState } from "@/components/empty-state";
import { RefNoPill, VisitStatusBadge } from "@/components/status-badge";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { formatDateTime, formatINR, formatTime } from "@/lib/utils";

export interface OpVisitRow {
  id: string;
  visit_number: string;
  status: string;
  created_at: string;
  patients: {
    ref_no: string;
    name: string;
    gender: string;
    age: number;
    phone: string;
  } | null;
  doctors: {
    name: string;
    consultation_fee: number;
  } | null;
}

export interface ReadyReportRow {
  id: string;
  title: string;
  report_date: string;
  file_name: string | null;
  patients: {
    ref_no: string;
    name: string;
    phone: string;
  } | null;
}

export function OpDashboardClient({
  initialStats,
  recentVisits,
  initialReadyReports,
}: {
  initialStats: {
    todayVisits: number;
    pendingBills: number;
    reportsReady: number;
    todayRevenue: number;
  };
  recentVisits: OpVisitRow[];
  initialReadyReports: ReadyReportRow[];
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [reports, setReports] = React.useState<ReadyReportRow[]>(initialReadyReports);

  // Realtime listener so reports uploaded by Lab immediately appear in OP!
  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("op-live-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lab_reports" },
        async () => {
          const { data } = await supabase
            .from("lab_reports")
            .select("id, title, report_date, file_name, patients(ref_no, name, phone)")
            .order("report_date", { ascending: false })
            .limit(8);
          if (data) setReports(data as unknown as ReadyReportRow[]);
          router.refresh();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lab_orders" },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  return (
    <div className="space-y-6">
      {/* Primary Action Strip: [New Patient] [Old Patient] + Instant Ref No Search */}
      <div className="rounded-lg border border-brand-teal/25 bg-card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-orange" />
              {t(lang, "patient_counter")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {lang === "te"
                ? "కొత్త రోగిని నమోదు చేయండి, ల్యాబ్ టెస్ట్‌లు జోడించండి లేదా రిపోర్ట్స్ ప్రింట్ చేయండి."
                : "Register a new patient, add lab tests, or print uploaded reports."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild size="lg" variant="default">
              <Link href="/op/new">
                <UserPlus className="h-4 w-4" />
                {t(lang, "new_patient")}
              </Link>
            </Button>
            <Button asChild variant="orange" size="lg">
              <Link href="/op/patients">
                <Users className="h-4 w-4" />
                {t(lang, "old_patient")}
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-border">
          <RefSearchBox autoFocus />
        </div>
      </div>

      {/* Compact 4-stat KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "todays_visits")}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {initialStats.todayVisits}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "reports_uploaded")}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-brand-teal dark:text-[#7ad1d0] tabular-nums">
            {initialStats.reportsReady}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-orange bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "pending_payments")}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-brand-orange tabular-nums">
            {initialStats.pendingBills}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-orange bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "today_op_lab")}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {formatINR(initialStats.todayRevenue)}
          </p>
        </div>
      </div>

      {/* Main Grid: Recent OP Visits + Live Lab Reports Ready */}
      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        {/* Recent Visits Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              {t(lang, "recent_patients")}
            </CardTitle>
            <Link
              href="/op/patients"
              className="text-xs font-medium text-brand-teal hover:underline"
            >
              {t(lang, "view_all")}
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentVisits.length === 0 ? (
              <div className="p-5 pt-1">
                <EmptyState
                  icon={Users}
                  title="No patients registered yet"
                  description="Click New Patient to generate the first 6-digit Ref No (000101)."
                  action={
                    <Button asChild size="sm">
                      <Link href="/op/new">
                        <UserPlus className="h-3.5 w-3.5" />
                        New Patient
                      </Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                <ul className="divide-y divide-border sm:hidden">
                  {recentVisits.map((v) => (
                    <li key={v.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {v.patients && <RefNoPill refNo={v.patients.ref_no} />}
                          <span className="truncate text-sm font-semibold text-foreground">
                            {v.patients?.name ?? "—"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {v.doctors?.name ?? "—"} · {formatTime(v.created_at)}
                        </p>
                        <VisitStatusBadge status={v.status} />
                      </div>
                      {v.patients && (
                        <Button asChild variant="outline" size="sm" className="shrink-0">
                          <Link href={`/op/patient/${v.patients.ref_no}`}>Open</Link>
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref No</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead className="hidden sm:table-cell">Doctor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentVisits.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>
                        {v.patients && <RefNoPill refNo={v.patients.ref_no} />}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground leading-tight">
                          {v.patients?.name ?? "—"}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {v.patients?.gender}/{v.patients?.age} · {formatTime(v.created_at)}
                        </p>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                        {v.doctors?.name ?? "—"}
                      </TableCell>
                      <TableCell>
                        <VisitStatusBadge status={v.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {v.patients && (
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/op/patient/${v.patients.ref_no}`}>
                              Open
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Live Lab Reports Ready to Print */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-brand-teal" />
              {t(lang, "latest_lab_reports")}
            </CardTitle>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-brand-teal font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
              {t(lang, "live")}
            </span>
          </CardHeader>
          <CardContent className="pt-0">
            {reports.length === 0 ? (
              <EmptyState
                icon={FlaskConical}
                title="No lab reports uploaded yet"
                description="Uploaded report photos from Lab appear here automatically for printing."
              />
            ) : (
              <ul className="divide-y divide-border/80">
                {reports.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {r.patients && <RefNoPill refNo={r.patients.ref_no} />}
                        <span className="truncate text-xs font-medium text-foreground">
                          {r.patients?.name ?? "—"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {r.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground/80 tabular-nums">
                        {formatDateTime(r.report_date)}
                      </p>
                    </div>
                    <Button asChild variant="outline" size="sm" className="shrink-0">
                      <Link href={`/print/report/${r.id}`}>
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
