"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ban, CheckCircle2, ClipboardCheck, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BillTypeBadge, RefNoPill } from "@/components/status-badge";
import { formatDateTime, formatINRStrict } from "@/lib/utils";

export interface PendingBillItem {
  id: string;
  bill_number: string;
  bill_type: string;
  grand_total: number;
  created_at: string;
  patients: { ref_no: string; name: string } | null;
}

export interface VarianceShiftItem {
  id: string;
  department: string;
  variance: number;
  closed_at: string;
  notes: string;
  staff_profiles: { full_name: string } | null;
}

export function AdminApprovalsClient({
  pendingBills,
  varianceShifts,
}: {
  pendingBills: PendingBillItem[];
  varianceShifts: VarianceShiftItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [voidTarget, setVoidTarget] = React.useState<PendingBillItem | null>(null);
  const [voidReason, setVoidReason] = React.useState("");

  const handleCollect = async (bill: PendingBillItem, method: "cash" | "upi" | "card") => {
    setBusyId(bill.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_bill_paid", {
        p_bill_id: bill.id,
        p_payment_method: method,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`${bill.bill_number} marked Paid (${method.toUpperCase()})`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget || !voidReason.trim()) return;
    setBusyId(voidTarget.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("void_bill", {
        p_bill_id: voidTarget.id,
        p_reason: voidReason.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Voided ${voidTarget.bill_number}`);
      setVoidTarget(null);
      setVoidReason("");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const pendingTotal = pendingBills.reduce((s, b) => s + Number(b.grand_total), 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Pending Bills</p>
            <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">{pendingBills.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Outstanding Amount</p>
            <p className="mt-1.5 text-2xl font-semibold tabular-nums">{formatINRStrict(pendingTotal)}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 lg:col-span-1">
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Shift Cash Variances</p>
            <p className="mt-1.5 text-2xl font-semibold text-brand-teal tabular-nums">{varianceShifts.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Bills Queue */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2 border-b border-border flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-brand-teal" />
            Pending Bill Collections ({pendingBills.length})
          </CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/patients">Full Ledger</Link>
          </Button>
        </CardHeader>

        {/* Mobile cards */}
        <div className="divide-y divide-border sm:hidden">
          {pendingBills.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <CheckCircle2 className="h-6 w-6 text-brand-teal mx-auto" />
              <p className="text-xs text-muted-foreground">Zero pending bills awaiting collection.</p>
            </div>
          ) : pendingBills.map((b) => (
            <div key={b.id} className="p-4 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono font-semibold">{b.bill_number}</p>
                  {b.patients && <p className="text-muted-foreground">#{b.patients.ref_no} · {b.patients.name}</p>}
                </div>
                <span className="font-semibold text-sm tabular-nums">{formatINRStrict(b.grand_total)}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" disabled={busyId === b.id} onClick={() => handleCollect(b, "cash")}>Cash</Button>
                <Button size="sm" variant="outline" disabled={busyId === b.id} onClick={() => handleCollect(b, "upi")}>UPI</Button>
                <Button size="sm" variant="outline" disabled={busyId === b.id} onClick={() => handleCollect(b, "card")}>Card</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setVoidTarget(b)}>
                  <Ban className="h-3.5 w-3.5" /> Void
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bill No</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Dept</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingBills.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                    Zero pending bills awaiting collection.
                  </TableCell>
                </TableRow>
              ) : pendingBills.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs font-semibold">{b.bill_number}</TableCell>
                  <TableCell>
                    {b.patients && (
                      <Link href={`/admin/patients/${b.patients.ref_no}`} className="flex items-center gap-2 hover:text-brand-teal">
                        <RefNoPill refNo={b.patients.ref_no} />
                        <span className="text-xs font-medium">{b.patients.name}</span>
                      </Link>
                    )}
                  </TableCell>
                  <TableCell><BillTypeBadge type={b.bill_type} /></TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(b.created_at)}</TableCell>
                  <TableCell className="text-right text-xs font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild size="icon-sm" variant="ghost" title="Print bill">
                        <Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /></Link>
                      </Button>
                      <Button size="sm" disabled={busyId === b.id} onClick={() => handleCollect(b, "cash")}>
                        {busyId === b.id && <Loader2 className="h-3 w-3 animate-spin" />}
                        Cash
                      </Button>
                      <Button size="sm" variant="outline" disabled={busyId === b.id} onClick={() => handleCollect(b, "upi")}>UPI</Button>
                      <Button size="sm" variant="outline" disabled={busyId === b.id} onClick={() => handleCollect(b, "card")}>Card</Button>
                      <Button size="icon-sm" variant="ghost" className="hover:text-destructive" title="Void bill" onClick={() => setVoidTarget(b)}>
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Shift Variances */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2 border-b border-border flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-brand-orange" />
            Shift Cash Variances ({varianceShifts.length})
          </CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/shifts">All Shifts</Link>
          </Button>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff</TableHead>
              <TableHead>Dept</TableHead>
              <TableHead>Closed</TableHead>
              <TableHead className="hidden md:table-cell">Note</TableHead>
              <TableHead className="text-right">Variance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {varianceShifts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                  All closed shifts balanced.
                </TableCell>
              </TableRow>
            ) : varianceShifts.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="text-xs font-medium">{s.staff_profiles?.full_name ?? "—"}</TableCell>
                <TableCell><Badge variant="outline" className="uppercase text-[10px]">{s.department}</Badge></TableCell>
                <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(s.closed_at)}</TableCell>
                <TableCell className="hidden md:table-cell text-xs text-muted-foreground truncate max-w-xs">{s.notes || "—"}</TableCell>
                <TableCell className="text-right text-xs font-semibold text-brand-orange tabular-nums">
                  {formatINRStrict(s.variance)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={Boolean(voidTarget)} onOpenChange={(o) => !o && setVoidTarget(null)}>
        <DialogContent onClose={() => setVoidTarget(null)}>
          <DialogHeader>
            <DialogTitle>Void Bill {voidTarget?.bill_number}</DialogTitle>
            <DialogDescription>
              Audit-safe cancellation; pharmacy stock is automatically restored and logged in audit history.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleVoid} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Input value={voidReason} onChange={(e) => setVoidReason(e.target.value)} placeholder="e.g. Duplicate entry" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVoidTarget(null)}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={busyId !== null}>
                {busyId !== null && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Void
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
