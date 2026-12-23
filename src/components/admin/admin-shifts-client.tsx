"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Clock, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadCsv } from "@/lib/csv";
import { formatDateTime, formatINRStrict, ROLE_LABELS } from "@/lib/utils";
import type { CashShift } from "@/types/hospital";

export type ShiftAuditRow = CashShift & {
  staff_profiles: { full_name: string; role: string } | null;
};

export function AdminShiftsClient({ shifts }: { shifts: ShiftAuditRow[] }) {
  const [statusFilter, setStatusFilter] = React.useState<"all" | "open" | "closed" | "variance">("all");
  const [deptFilter, setDeptFilter] = React.useState("all");

  const filtered = shifts.filter((s) => {
    if (deptFilter !== "all" && s.department !== deptFilter) return false;
    if (statusFilter === "open" && s.status !== "open") return false;
    if (statusFilter === "closed" && s.status !== "closed") return false;
    if (statusFilter === "variance" && (s.status !== "closed" || Number(s.variance ?? 0) === 0)) return false;
    return true;
  });

  const openCount = shifts.filter((s) => s.status === "open").length;
  const closedCount = shifts.filter((s) => s.status === "closed").length;
  const varianceCount = shifts.filter((s) => s.status === "closed" && Number(s.variance ?? 0) !== 0).length;
  const netVariance = shifts
    .filter((s) => s.status === "closed")
    .reduce((sum, s) => sum + Number(s.variance ?? 0), 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Active Open Shifts</p>
            <p className="mt-1.5 text-2xl font-semibold text-brand-teal tabular-nums">{openCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Closed Shifts</p>
            <p className="mt-1.5 text-2xl font-semibold tabular-nums">{closedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Shifts w/ Variance</p>
            <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">{varianceCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Net Cash Variance</p>
            <p className={`mt-1.5 text-2xl font-semibold tabular-nums ${netVariance !== 0 ? "text-brand-orange" : "text-brand-teal"}`}>
              {formatINRStrict(netVariance)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="w-44 bg-card h-9">
            <option value="all">All Statuses</option>
            <option value="open">Open Only</option>
            <option value="closed">Closed Only</option>
            <option value="variance">Variance Flagged</option>
          </Select>
          <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-40 bg-card h-9">
            <option value="all">All Departments</option>
            <option value="op">OP Reception</option>
            <option value="lab">Laboratory</option>
            <option value="pharmacy">Pharmacy</option>
          </Select>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={filtered.length === 0}
          onClick={() =>
            downloadCsv(
              "swetha-cash-shifts.csv",
              ["Staff", "Department", "Status", "Opened", "Closed", "Opening Float", "Expected Cash", "Counted Cash", "Expected UPI", "Expected Card", "Variance", "Notes"],
              filtered.map((s) => [
                s.staff_profiles?.full_name ?? "",
                s.department,
                s.status,
                s.opened_at,
                s.closed_at ?? "",
                s.opening_float,
                s.expected_cash ?? "",
                s.counted_cash ?? "",
                s.expected_upi ?? "",
                s.expected_card ?? "",
                s.variance ?? "",
                s.notes,
              ])
            )
          }
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="pb-2 border-b border-border">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-teal" />
            Counter Cash Shifts Audit ({filtered.length})
          </CardTitle>
        </CardHeader>

        {/* Mobile cards */}
        <div className="divide-y divide-border sm:hidden">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">No cash shifts match this filter.</p>
          ) : (
            filtered.map((s) => (
              <div key={s.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{s.staff_profiles?.full_name ?? "Staff"}</p>
                    <p className="uppercase text-[10px] text-muted-foreground">{s.department} · {formatDateTime(s.opened_at)}</p>
                  </div>
                  <Badge variant={s.status === "open" ? "default" : Number(s.variance ?? 0) !== 0 ? "orange" : "outline"}>
                    {s.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-1 text-muted-foreground">
                  <span>Float: <strong className="text-foreground tabular-nums">{formatINRStrict(s.opening_float)}</strong></span>
                  <span>Expected: <strong className="text-foreground tabular-nums">{s.expected_cash != null ? formatINRStrict(s.expected_cash) : "—"}</strong></span>
                  <span>Counted: <strong className="text-foreground tabular-nums">{s.counted_cash != null ? formatINRStrict(s.counted_cash) : "—"}</strong></span>
                  <span>Variance: <strong className={`tabular-nums ${Number(s.variance ?? 0) !== 0 ? "text-brand-orange" : "text-brand-teal"}`}>{s.variance != null ? formatINRStrict(s.variance) : "—"}</strong></span>
                </div>
                {s.notes && <p className="text-[11px] text-muted-foreground italic">{s.notes}</p>}
              </div>
            ))
          )}
        </div>

        <div className="hidden sm:block overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff</TableHead>
                <TableHead>Dept</TableHead>
                <TableHead>Opened / Closed</TableHead>
                <TableHead className="text-right">Float</TableHead>
                <TableHead className="text-right">Expected Cash</TableHead>
                <TableHead className="text-right">Counted</TableHead>
                <TableHead className="text-right">UPI / Card</TableHead>
                <TableHead className="text-right">Variance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-xs text-muted-foreground">
                    No cash shifts recorded yet. Shifts appear here as OP, Lab, and Pharmacy staff open and close counters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((s) => {
                  const hasVar = s.status === "closed" && Number(s.variance ?? 0) !== 0;
                  return (
                    <TableRow key={s.id}>
                      <TableCell>
                        <p className="text-xs font-semibold">{s.staff_profiles?.full_name ?? "—"}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {s.staff_profiles?.role ? ROLE_LABELS[s.staff_profiles.role as keyof typeof ROLE_LABELS] ?? s.staff_profiles.role : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase text-[10px]">{s.department}</Badge>
                      </TableCell>
                      <TableCell className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
                        <p>{formatDateTime(s.opened_at)}</p>
                        <p>{s.closed_at ? `Closed ${formatDateTime(s.closed_at)}` : "Active now"}</p>
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatINRStrict(s.opening_float)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{s.expected_cash != null ? formatINRStrict(s.expected_cash) : "—"}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{s.counted_cash != null ? formatINRStrict(s.counted_cash) : "—"}</TableCell>
                      <TableCell className="text-right text-[11px] tabular-nums text-muted-foreground">
                        {s.expected_upi != null || s.expected_card != null
                          ? `${formatINRStrict(s.expected_upi ?? 0)} / ${formatINRStrict(s.expected_card ?? 0)}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums font-semibold">
                        {s.variance != null ? (
                          <span className={hasVar ? "text-brand-orange inline-flex items-center gap-1" : "text-brand-teal inline-flex items-center gap-1"}>
                            {hasVar ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                            {formatINRStrict(s.variance)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.status === "open" ? "default" : hasVar ? "orange" : "outline"}>
                          {s.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
