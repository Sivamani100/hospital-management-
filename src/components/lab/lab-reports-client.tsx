"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, FileText, Printer, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { RefNoPill } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { cn, formatDateTime } from "@/lib/utils";

export interface LabReportArchiveRow {
  id: string;
  lab_order_id: string;
  title: string;
  file_name: string | null;
  mime_type: string | null;
  is_critical: boolean;
  report_date: string;
  patients: { ref_no: string; name: string; phone: string } | null;
}

export function LabReportsClient({ reports }: { reports: LabReportArchiveRow[] }) {
  const [query, setQuery] = React.useState("");
  const [onlyCritical, setOnlyCritical] = React.useState(false);

  const filtered = reports.filter((r) => {
    if (onlyCritical && !r.is_critical) return false;
    const t = query.trim().toLowerCase();
    if (!t) return true;
    return (
      r.title.toLowerCase().includes(t) ||
      r.patients?.ref_no.toLowerCase().includes(t) ||
      r.patients?.name.toLowerCase().includes(t)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Ref No, patient, or test..." className="pl-9 bg-card" />
        </div>
        <button
          type="button"
          onClick={() => setOnlyCritical((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium cursor-pointer",
            onlyCritical ? "border-brand-orange bg-brand-orange-soft text-[#b53a07]" : "border-border bg-card text-muted-foreground"
          )}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Critical Only ({reports.filter((r) => r.is_critical).length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No uploaded reports found" description="Completed test report photos will appear here automatically." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <Card key={r.id} className={r.is_critical ? "border-brand-orange/50" : ""}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {r.patients && <RefNoPill refNo={r.patients.ref_no} />}
                      <span className="truncate text-sm font-semibold">{r.patients?.name}</span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-foreground line-clamp-2">{r.title}</p>
                    <p className="text-[11px] text-muted-foreground tabular-nums mt-0.5">{formatDateTime(r.report_date)}</p>
                  </div>
                  {r.is_critical && <Badge variant="orange">Critical</Badge>}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Button asChild size="sm">
                    <Link href={`/print/report/${r.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/lab/orders/${r.lab_order_id}`}>Order</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
