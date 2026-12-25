"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Calendar,
  History,
  Printer,
  Search,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { RefNoPill, VisitStatusBadge } from "@/components/status-badge";
import { formatDate, GENDER_LABELS } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export interface DoctorPatientSummary {
  patient: Patient;
  latestVisitId: string;
  latestVisitNumber: string;
  latestVisitDate: string;
  latestVisitStatus: string;
  latestTokenNo: number | null;
  latestComplaint: string | null;
  totalVisits: number;
  rxCount: number;
  pharmacyCount: number;
  labReportCount: number;
  latestRxNumber: string | null;
  latestDiagnosis: string | null;
  latestMedsSummary: string | null;
  followUpDate: string | null;
  admittedBed: string | null;
  allergies: string[];
}

export function DoctorPatientsClient({
  patients,
  initialQuery = "",
}: {
  patients: DoctorPatientSummary[];
  initialQuery?: string;
}) {
  const [query, setQuery] = React.useState(initialQuery);
  const [onlyAdmitted, setOnlyAdmitted] = React.useState(false);

  const filtered = React.useMemo(() => {
    const term = query.trim().toLowerCase();
    return patients.filter((item) => {
      if (onlyAdmitted && !item.admittedBed) return false;
      if (!term) return true;
      return (
        item.patient.ref_no.toLowerCase().includes(term) ||
        item.patient.name.toLowerCase().includes(term) ||
        item.patient.phone.includes(term) ||
        (item.latestDiagnosis ?? "").toLowerCase().includes(term) ||
        (item.latestMedsSummary ?? "").toLowerCase().includes(term) ||
        (item.latestRxNumber ?? "").toLowerCase().includes(term)
      );
    });
  }, [patients, query, onlyAdmitted]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Ref No, Patient Name, Phone, Diagnosis, or Medicine..."
            className="pl-9 bg-card"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={onlyAdmitted ? "orange" : "outline"}
            onClick={() => setOnlyAdmitted((v) => !v)}
          >
            <BedDouble className="h-3.5 w-3.5" />
            Admitted ({patients.filter((p) => Boolean(p.admittedBed)).length})
          </Button>
          <span className="text-xs font-medium text-muted-foreground px-1 tabular-nums">
            {filtered.length} Patient{filtered.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients found"
          description="Patients registered under your consultation appear here automatically."
        />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {filtered.map((item) => {
            const totalMedRecords = item.rxCount + item.pharmacyCount;
            return (
              <Card key={item.patient.id} className="hover:border-brand-teal/40 transition-colors">
                <CardContent className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <RefNoPill refNo={item.patient.ref_no} />
                        <span className="text-base font-semibold text-foreground truncate">
                          {item.patient.name}
                        </span>
                        <VisitStatusBadge status={item.latestVisitStatus} />
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {GENDER_LABELS[item.patient.gender] ?? item.patient.gender} · {item.patient.age} yrs · Ph {item.patient.phone}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground shrink-0 tabular-nums text-right">
                      {item.totalVisits} visit{item.totalVisits === 1 ? "" : "s"}
                      {totalMedRecords > 0 ? ` · ${totalMedRecords} Rx/Meds` : ""}
                      {item.labReportCount > 0 ? ` · ${item.labReportCount} Lab` : ""}
                    </span>
                  </div>

                  {item.allergies.length > 0 && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-brand-orange">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Allergies: {item.allergies.join(", ")}
                    </p>
                  )}

                  {item.admittedBed && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-brand-teal">
                      <BedDouble className="h-3.5 w-3.5 shrink-0" />
                      IP Admitted: {item.admittedBed}
                    </p>
                  )}

                  <div className="rounded-lg border border-border bg-muted/20 px-3.5 py-2.5 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                      <span>
                        Last Visit:{" "}
                        <strong className="text-foreground">{formatDate(item.latestVisitDate)}</strong>
                      </span>
                      {item.followUpDate && (
                        <span className="inline-flex items-center gap-1 text-brand-teal font-medium">
                          <Calendar className="h-3 w-3" /> Follow-up: {formatDate(item.followUpDate)}
                        </span>
                      )}
                    </div>
                    {item.latestDiagnosis ? (
                      <p className="text-foreground font-medium">
                        Diagnosis: {item.latestDiagnosis}
                      </p>
                    ) : item.latestComplaint ? (
                      <p className="text-foreground">Complaint: {item.latestComplaint}</p>
                    ) : null}
                    {item.latestMedsSummary && (
                      <p className="text-muted-foreground truncate">
                        Recent Meds: <span className="text-foreground">{item.latestMedsSummary}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/doctor/patients/${item.patient.ref_no}`}>
                          <History className="h-3.5 w-3.5" />
                          Full History
                        </Link>
                      </Button>
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        title="Print Latest OP Sheet"
                        aria-label="Print Latest OP Sheet"
                      >
                        <Link href={`/print/op-sheet/${item.latestVisitId}`}>
                          <Printer className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                    <Button asChild size="sm" variant={item.latestVisitStatus === "completed" ? "outline" : "default"}>
                      <Link href={`/doctor/consult/${item.latestVisitId}`}>
                        {item.latestVisitStatus === "completed" ? "View Latest Visit" : "Consult & Write Rx"}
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
