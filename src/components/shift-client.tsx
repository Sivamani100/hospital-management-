"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2, Lock, Play } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatINRStrict, type StaffRole } from "@/lib/utils";
import type { CashShift } from "@/types/hospital";

export function ShiftClient({
  role,
  openShift,
  recentShifts,
  liveTotals,
}: {
  role: StaffRole;
  openShift: CashShift | null;
  recentShifts: (CashShift & { staff_profiles?: { full_name: string } | null })[];
  liveTotals: { cash: number; upi: number; card: number };
}) {
  const router = useRouter();
  const [openingFloat, setOpeningFloat] = React.useState("0");
  const [countedCash, setCountedCash] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const dept =
    role === "op_staff"
      ? "op"
      : role === "lab_tech"
        ? "lab"
        : role === "pharmacist"
          ? "pharmacy"
          : "admin";

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("open_cash_shift", {
        p_department: dept,
        p_opening_float: Number(openingFloat) || 0,
        p_notes: notes.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Counter shift opened");
      setNotes("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openShift) return;
    if (countedCash === "") {
      toast.error("Enter actual counted cash in drawer");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("close_cash_shift", {
        p_shift_id: openShift.id,
        p_counted_cash: Number(countedCash),
        p_notes: notes.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Shift closed and handover saved");
      setCountedCash("");
      setNotes("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const expectedCash = openShift ? Number(openShift.opening_float) + liveTotals.cash : 0;
  const liveVariance =
    openShift && countedCash !== "" ? Number(countedCash) - expectedCash : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] items-start">
        {!openShift ? (
          <Card>
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="flex items-center gap-2">
                <Play className="h-4 w-4 text-brand-teal" />
                Open Counter Shift
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Record your opening cash float before starting counter billing.
              </p>
            </CardHeader>
            <CardContent className="p-5">
              <form onSubmit={handleOpenShift} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="open-float">Opening Cash Float (₹)</Label>
                  <Input
                    id="open-float"
                    type="number"
                    min={0}
                    step="0.01"
                    value={openingFloat}
                    onChange={(e) => setOpeningFloat(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="open-notes">Shift Notes (optional)</Label>
                  <Textarea
                    id="open-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Morning desk handover"
                  />
                </div>
                <Button type="submit" disabled={busy} size="lg" className="w-full sm:w-auto">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Start Shift
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-brand-teal/40">
            <CardHeader className="pb-3 border-b border-border bg-brand-teal-soft/50">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-brand-teal" />
                  Active Shift ({openShift.department.toUpperCase()})
                </CardTitle>
                <Badge variant="solid">Open</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Started {formatDateTime(openShift.opened_at)}
              </p>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[10px] uppercase text-muted-foreground">Opening</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums">
                    {formatINRStrict(openShift.opening_float)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[10px] uppercase text-muted-foreground">Cash In</p>
                  <p className="mt-1 text-sm font-semibold text-brand-teal tabular-nums">
                    {formatINRStrict(liveTotals.cash)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[10px] uppercase text-muted-foreground">UPI In</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums">
                    {formatINRStrict(liveTotals.upi)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[10px] uppercase text-muted-foreground">Card In</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums">
                    {formatINRStrict(liveTotals.card)}
                  </p>
                </div>
              </div>

              <div className="rounded-md bg-brand-teal-soft px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-brand-teal">
                  Expected Cash in Drawer
                </span>
                <span className="text-base font-semibold text-brand-teal tabular-nums">
                  {formatINRStrict(expectedCash)}
                </span>
              </div>

              <form onSubmit={handleCloseShift} className="space-y-3.5 pt-2 border-t border-border">
                <div className="space-y-1.5">
                  <Label htmlFor="counted-cash">Counted Cash in Drawer (₹) *</Label>
                  <Input
                    id="counted-cash"
                    type="number"
                    min={0}
                    step="0.01"
                    value={countedCash}
                    onChange={(e) => setCountedCash(e.target.value)}
                    placeholder="Enter physical cash total"
                    className="tabular-nums"
                    required
                  />
                  {liveVariance !== null && (
                    <p
                      className={`text-xs font-medium tabular-nums ${
                        liveVariance === 0
                          ? "text-brand-teal"
                          : "text-brand-orange"
                      }`}
                    >
                      Variance: {liveVariance >= 0 ? "+" : ""}
                      {formatINRStrict(liveVariance)}{" "}
                      {liveVariance === 0 ? "(Balanced)" : liveVariance > 0 ? "(Over)" : "(Short)"}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="close-notes">Handover Notes</Label>
                  <Textarea
                    id="close-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any remarks for next shift"
                  />
                </div>
                <Button type="submit" disabled={busy} size="lg" variant="orange" className="w-full sm:w-auto">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  Close &amp; Handover Shift
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Shift Handover Checklist</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-2.5 text-xs text-brand-graphite leading-relaxed">
            <p>1. Open your shift at the start of duty with exact cash float.</p>
            <p>2. Every Paid bill (OP, Lab, Pharmacy) recorded during your shift automatically links to your expected cash / UPI / card totals.</p>
            <p>3. At end of duty, count physical cash and close the shift. Any variance is automatically logged for Admin review.</p>
          </CardContent>
        </Card>
      </div>

      {/* Shift History */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle>Recent Shifts</CardTitle>
        </CardHeader>
        {recentShifts.length > 0 && (
          <ul className="divide-y divide-border sm:hidden">
            {recentShifts.map((s) => (
              <li key={s.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{s.staff_profiles?.full_name ?? "—"}</p>
                    <p className="text-muted-foreground uppercase text-[10px] tabular-nums">
                      {s.department} · {formatDateTime(s.opened_at)}
                    </p>
                  </div>
                  <Badge variant={s.status === "open" ? "orange" : "outline"} className="capitalize">{s.status}</Badge>
                </div>
                <div className="flex items-center justify-between text-muted-foreground tabular-nums">
                  <span>Expected: <strong className="text-foreground">{s.expected_cash !== null ? formatINRStrict(s.expected_cash) : "—"}</strong></span>
                  <span>Var: <strong className={s.variance && s.variance !== 0 ? "text-brand-orange" : "text-brand-teal"}>{s.variance !== null ? formatINRStrict(s.variance) : "—"}</strong></span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className={recentShifts.length > 0 ? "hidden sm:block" : "block"}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff</TableHead>
              <TableHead>Dept</TableHead>
              <TableHead>Opened</TableHead>
              <TableHead className="text-right">Expected</TableHead>
              <TableHead className="text-right">Counted</TableHead>
              <TableHead className="text-right">Variance</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentShifts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                  No shifts recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              recentShifts.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium text-xs">
                    {s.staff_profiles?.full_name ?? "—"}
                  </TableCell>
                  <TableCell className="uppercase text-xs text-muted-foreground">
                    {s.department}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {formatDateTime(s.opened_at)}
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {s.expected_cash !== null ? formatINRStrict(s.expected_cash) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-xs tabular-nums">
                    {s.counted_cash !== null ? formatINRStrict(s.counted_cash) : "—"}
                  </TableCell>
                  <TableCell
                    className={`text-right text-xs font-semibold tabular-nums ${
                      s.variance && s.variance !== 0 ? "text-brand-orange" : "text-brand-teal"
                    }`}
                  >
                    {s.variance !== null ? formatINRStrict(s.variance) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={s.status === "open" ? "orange" : "outline"}>
                      {s.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </div>
      </Card>
    </div>
  );
}
