"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  ClipboardList,
  Edit3,
  Eye,
  Pill,
  Printer,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { RefNoPill } from "@/components/status-badge";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import type { Patient, Prescription, PrescriptionItem } from "@/types/hospital";

export interface DoctorRxArchiveRow extends Prescription {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "age" | "gender" | "phone"> | null;
  prescription_items: PrescriptionItem[];
  visits: { visit_number: string; visit_date: string; token_no: number | null } | null;
}

const RX_STATUS_STYLE: Record<string, string> = {
  active: "bg-brand-teal-soft text-brand-teal border-brand-teal/30",
  dispensed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  draft: "bg-brand-orange-soft text-[#b53a07] border-brand-orange/35",
  cancelled: "bg-muted text-muted-foreground border-border",
};

export function DoctorPrescriptionsClient({
  prescriptions,
}: {
  prescriptions: DoctorRxArchiveRow[];
}) {
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "dispensed" | "draft"
  >("all");

  const filtered = React.useMemo(() => {
    const term = query.trim().toLowerCase();
    return prescriptions.filter((rx) => {
      if (statusFilter !== "all" && rx.status !== statusFilter) return false;
      if (!term) return true;
      return (
        rx.rx_number.toLowerCase().includes(term) ||
        (rx.diagnosis ?? "").toLowerCase().includes(term) ||
        rx.patients?.name.toLowerCase().includes(term) ||
        rx.patients?.ref_no.toLowerCase().includes(term) ||
        rx.prescription_items.some((it) => it.medicine_name.toLowerCase().includes(term))
      );
    });
  }, [prescriptions, query, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Rx No, Ref No, Patient, Diagnosis, or Medicine..."
            className="pl-9 bg-card"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["all", "active", "dispensed", "draft"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize border cursor-pointer",
                statusFilter === st
                  ? "bg-brand-teal text-white border-brand-teal"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No prescriptions match this filter"
          description="Write a prescription from your Consultation Queue to see it here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((rx) => (
            <Card key={rx.id} className="hover:border-brand-teal/40 transition-colors">
              <CardContent className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono font-semibold text-xs">
                        {rx.rx_number}
                      </Badge>
                      {rx.patients && <RefNoPill refNo={rx.patients.ref_no} />}
                      <span className="text-base font-semibold text-foreground">
                        {rx.patients?.name ?? "Patient"}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn("capitalize text-[11px]", RX_STATUS_STYLE[rx.status] ?? "")}
                      >
                        {rx.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Updated {formatDateTime(rx.updated_at)}
                      {rx.visits?.visit_number ? ` · ${rx.visits.visit_number}` : ""}
                      {rx.visits?.token_no != null ? ` · MR-${rx.visits.token_no}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/print/op-sheet/${rx.visit_id}`}>
                        <Printer className="h-3.5 w-3.5" />
                        Print Rx Sheet PDF
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      variant={rx.status === "draft" ? "default" : "outline"}
                    >
                      <Link href={`/doctor/consult/${rx.visit_id}`}>
                        {rx.status === "draft" ? (
                          <>
                            <Edit3 className="h-3.5 w-3.5" />
                            Continue Draft
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            View Visit
                          </>
                        )}
                      </Link>
                    </Button>
                  </div>
                </div>

                {rx.diagnosis && (
                  <p className="text-xs text-foreground">
                    <span className="font-semibold text-brand-teal">Diagnosis:</span> {rx.diagnosis}
                  </p>
                )}

                {rx.prescription_items.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rx.prescription_items
                      .slice()
                      .sort((a, b) => a.sort_order - b.sort_order)
                      .map((it) => (
                        <Badge
                          key={it.id}
                          variant="outline"
                          className="bg-muted/35 text-xs font-normal gap-1 py-1"
                        >
                          <Pill className="h-3 w-3 text-brand-teal" />
                          <strong className="font-medium">{it.medicine_name}</strong>
                          <span className="text-muted-foreground">
                            · {it.dose_regimen} ({it.duration_days}d · qty {it.quantity})
                          </span>
                        </Badge>
                      ))}
                  </div>
                )}

                {rx.follow_up_date && (
                  <p className="text-xs text-brand-teal flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Follow-up: {formatDate(rx.follow_up_date)}
                    {rx.follow_up_notes ? ` — ${rx.follow_up_notes}` : ""}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
