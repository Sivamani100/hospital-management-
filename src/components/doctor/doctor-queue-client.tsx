"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FlaskConical,
  History,
  Printer,
  Search,
  Stethoscope,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { RefNoPill, VisitStatusBadge } from "@/components/status-badge";
import { cn, formatDate, formatTime, GENDER_LABELS } from "@/lib/utils";
import type { Doctor, Patient, Visit } from "@/types/hospital";

export interface DoctorQueueVisitRow extends Visit {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "age" | "gender" | "phone"> | null;
  prescriptions: {
    id: string;
    rx_number: string;
    diagnosis: string | null;
    status: string;
    updated_at: string;
  }[];
  labSummary: {
    orderCount: number;
    reportCount: number;
    hasCritical: boolean;
  };
}

type QueueFilter = "pending" | "reports_ready" | "lab_ordered" | "completed" | "all";

export function DoctorQueueClient({
  doctor,
  todayStr,
  initialVisits,
  rxCount30,
}: {
  doctor: Doctor | null;
  todayStr: string;
  initialVisits: DoctorQueueVisitRow[];
  rxCount30: number;
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<QueueFilter>("pending");
  const [query, setQuery] = React.useState("");
  const [scope, setScope] = React.useState<"today" | "all">("today");

  React.useEffect(() => {
    if (!doctor) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`doctor-queue-${doctor.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "visits",
          filter: `doctor_id=eq.${doctor.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lab_reports" },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "prescriptions",
          filter: `doctor_id=eq.${doctor.id}`,
        },
        () => router.refresh()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [doctor, router]);

  const scopedVisits = React.useMemo(() => {
    if (scope === "today") {
      return initialVisits.filter((v) => v.visit_date === todayStr);
    }
    return initialVisits;
  }, [initialVisits, scope, todayStr]);

  const todayVisits = React.useMemo(
    () => initialVisits.filter((v) => v.visit_date === todayStr && v.status !== "cancelled"),
    [initialVisits, todayStr]
  );

  const counts = React.useMemo(() => {
    return {
      todayTotal: todayVisits.length,
      waiting: todayVisits.filter((v) => v.status === "registered").length,
      reportsReady: initialVisits.filter((v) => v.status === "reports_ready").length,
      labOrdered: initialVisits.filter((v) => v.status === "lab_ordered").length,
      completedToday: todayVisits.filter((v) => v.status === "completed").length,
    };
  }, [todayVisits, initialVisits]);

  const filtered = React.useMemo(() => {
    const base =
      filter === "reports_ready" || filter === "lab_ordered"
        ? initialVisits
        : scopedVisits;

    return base.filter((v) => {
      if (v.status === "cancelled") return false;
      if (filter === "pending") {
        if (!["registered", "reports_ready"].includes(v.status)) return false;
      } else if (filter === "reports_ready") {
        if (v.status !== "reports_ready") return false;
      } else if (filter === "lab_ordered") {
        if (v.status !== "lab_ordered") return false;
      } else if (filter === "completed") {
        if (v.status !== "completed") return false;
      }

      const term = query.trim().toLowerCase();
      if (!term) return true;
      return (
        v.patients?.ref_no.toLowerCase().includes(term) ||
        v.patients?.name.toLowerCase().includes(term) ||
        v.patients?.phone.includes(term) ||
        v.visit_number.toLowerCase().includes(term) ||
        (v.chief_complaint ?? "").toLowerCase().includes(term) ||
        (v.token_no != null && `mr-${v.token_no}`.includes(term))
      );
    });
  }, [filter, initialVisits, scopedVisits, query]);

  return (
    <div className="space-y-5">
      {/* Doctor Header Strip */}
      {doctor && (
        <Card className="border-brand-teal/20 bg-card">
          <CardContent className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-teal text-white">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-semibold text-foreground truncate">
                  {doctor.name}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {doctor.qualifications} · {doctor.specialization} · Reg {doctor.registration_no}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/doctor/prescriptions">
                  <ClipboardList className="h-3.5 w-3.5" />
                  Prescriptions
                </Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/doctor/patients">
                  <Users className="h-3.5 w-3.5" />
                  My Patients
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card
          className="cursor-pointer transition-colors hover:border-brand-teal/40"
          onClick={() => {
            setScope("today");
            setFilter("pending");
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Waiting Today</span>
              <Clock className="h-4 w-4 text-brand-teal" />
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-brand-ink tabular-nums">
              {counts.waiting}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              of {counts.todayTotal} registered today
            </p>
          </CardContent>
        </Card>

        <Card
          className={cn(
            "cursor-pointer transition-colors hover:border-brand-orange/45",
            counts.reportsReady > 0 && "border-brand-orange/35 bg-brand-orange-soft/15"
          )}
          onClick={() => setFilter("reports_ready")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Lab Reports Back</span>
              <FlaskConical className="h-4 w-4 text-brand-orange" />
            </div>
            <p
              className={cn(
                "mt-1.5 text-2xl font-semibold tabular-nums",
                counts.reportsReady > 0 ? "text-brand-orange" : "text-foreground"
              )}
            >
              {counts.reportsReady}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {counts.labOrdered} currently at Lab
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-colors hover:border-brand-teal/40"
          onClick={() => {
            setScope("today");
            setFilter("completed");
          }}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Completed Today</span>
              <CheckCircle2 className="h-4 w-4 text-brand-teal" />
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-brand-teal tabular-nums">
              {counts.completedToday}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Consultations finished</p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-colors hover:border-brand-teal/40"
          onClick={() => router.push("/doctor/prescriptions")}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Prescriptions (30d)</span>
              <ClipboardList className="h-4 w-4 text-brand-teal" />
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
              {rxCount30}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">Saved prescriptions</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "pending", label: "Waiting / Ready" },
                { id: "reports_ready", label: `Reports Ready (${counts.reportsReady})` },
                { id: "lab_ordered", label: `At Lab (${counts.labOrdered})` },
                { id: "completed", label: "Completed" },
                { id: "all", label: "All" },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as QueueFilter)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer",
                      active
                        ? "bg-brand-teal text-white border-brand-teal"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex rounded-md border border-border bg-muted/50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope("today")}
                className={cn(
                  "rounded px-2.5 py-1 font-medium cursor-pointer",
                  scope === "today" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
                )}
              >
                Today ({counts.todayTotal})
              </button>
              <button
                type="button"
                onClick={() => setScope("all")}
                className={cn(
                  "rounded px-2.5 py-1 font-medium cursor-pointer",
                  scope === "all" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
                )}
              >
                All Dates ({initialVisits.length})
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient by Name, Ref No, MR No, Phone, or Complaint..."
              className="pl-9 bg-background"
            />
          </div>
        </CardContent>
      </Card>

      {/* Clean Queue Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title={scope === "today" ? "No matching patients in today's queue" : "No visits match this filter"}
          description="Try switching to 'All Dates' or clearing your search filter."
          action={
            scope === "today" ? (
              <Button size="sm" variant="outline" onClick={() => setScope("all")}>
                Show Recent Dates
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((v) => {
            const latestRx = v.prescriptions?.[0] ?? null;
            return (
              <Card
                key={v.id}
                className={cn(
                  "transition-colors hover:border-brand-teal/40",
                  v.labSummary.hasCritical && "border-brand-orange/45"
                )}
              >
                <CardContent className="p-4 sm:p-5 flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {v.token_no != null && (
                        <Badge className="bg-brand-orange text-white font-mono text-xs px-2 py-0.5">
                          MR-{v.token_no}
                        </Badge>
                      )}
                      {v.patients && <RefNoPill refNo={v.patients.ref_no} />}
                      <span className="text-base font-semibold text-foreground">
                        {v.patients?.name ?? "Patient"}
                      </span>
                      <VisitStatusBadge status={v.status} />
                      {v.labSummary.hasCritical && (
                        <Badge variant="orange" className="gap-1 text-xs">
                          <AlertTriangle className="h-3 w-3" /> Critical Report
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground tabular-nums">
                      {v.patients
                        ? `${GENDER_LABELS[v.patients.gender] ?? v.patients.gender} · ${v.patients.age} yrs · Ph ${v.patients.phone}`
                        : ""}
                      {" · "}
                      {formatDate(v.visit_date)} · {formatTime(v.created_at)}
                    </p>

                    {(v.chief_complaint || latestRx) && (
                      <p className="text-xs text-foreground">
                        {v.chief_complaint && (
                          <>
                            <span className="text-muted-foreground">Complaint:</span>{" "}
                            {v.chief_complaint}
                          </>
                        )}
                        {v.chief_complaint && latestRx && <span className="text-muted-foreground"> · </span>}
                        {latestRx && (
                          <>
                            <span className="text-brand-teal font-medium">{latestRx.rx_number}</span>
                            {latestRx.diagnosis ? ` — ${latestRx.diagnosis}` : ""}
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {v.patients && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/doctor/patients/${v.patients.ref_no}`}>
                          <History className="h-3.5 w-3.5" />
                          History
                        </Link>
                      </Button>
                    )}
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      title="Print OP + Rx Sheet"
                      aria-label="Print OP + Rx Sheet"
                    >
                      <Link href={`/print/op-sheet/${v.id}`}>
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      variant={
                        latestRx && (latestRx.status === "active" || latestRx.status === "dispensed")
                          ? "outline"
                          : "default"
                      }
                    >
                      <Link href={`/doctor/consult/${v.id}`}>
                        {latestRx
                          ? latestRx.status === "draft"
                            ? "Continue Draft"
                            : "View Rx"
                          : "Consult"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
