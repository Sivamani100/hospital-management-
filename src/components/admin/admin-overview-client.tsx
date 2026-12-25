"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  BedDouble,
  Calculator,
  ClipboardCheck,
  Loader2,
  Printer,
  ReceiptText,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BillTypeBadge,
  PaymentStatusBadge,
  RefNoPill,
} from "@/components/status-badge";
import { usePrefs } from "@/components/theme-provider";
import { formatDateTime, formatINR, formatINRStrict } from "@/lib/utils";

export interface AdminBillRow {
  id: string;
  bill_number: string;
  bill_type: string;
  grand_total: number;
  refunded_amount?: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
  patients: { ref_no: string; name: string } | null;
}

export interface DailySeriesPoint {
  day: string;
  op: number;
  lab: number;
  pharmacy: number;
}

export function AdminOverviewClient({
  kpis,
  paymentSplit,
  dailySeries,
  recentBills,
  lowStockMeds,
}: {
  kpis: {
    todayTotal: number;
    opTotal: number;
    labTotal: number;
    pharmacyTotal: number;
    totalPatients: number;
    pendingLabOrders: number;
    lowStockCount: number;
    activeIpCount: number;
  };
  paymentSplit: { cash: number; upi: number; card: number; pending: number };
  dailySeries: DailySeriesPoint[];
  recentBills: AdminBillRow[];
  lowStockMeds: { id: string; name: string; form: string; stock_qty: number; reorder_level: number }[];
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [voidTarget, setVoidTarget] = React.useState<AdminBillRow | null>(null);
  const [voidReason, setVoidReason] = React.useState("");
  const [voiding, setVoiding] = React.useState(false);

  const handleVoidBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget || !voidReason.trim()) return;
    setVoiding(true);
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
      toast.success(`Bill ${voidTarget.bill_number} voided`);
      setVoidTarget(null);
      setVoidReason("");
      router.refresh();
    } finally {
      setVoiding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin-Only Quick Jump Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/admin/approvals", label: "Approvals Queue", sub: "Pending bills & cash variances", icon: ClipboardCheck },
          { href: "/admin/patients", label: "Bills & Patients", sub: "Split pay, refunds & voids", icon: ReceiptText },
          { href: "/admin/ip", label: "IP Wards & Beds", sub: `${kpis.activeIpCount} currently admitted`, icon: BedDouble },
          { href: "/admin/finance", label: "GST & Payouts", sub: "Tax slabs & doctor payouts", icon: Calculator },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-3.5 rounded-lg border border-border bg-card p-4 transition-colors hover:border-brand-orange/45 hover:bg-brand-orange-soft/20"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-brand-teal/25 bg-brand-teal-soft text-brand-teal group-hover:bg-brand-orange-soft group-hover:text-brand-orange">
                <Icon className="h-4 w-4" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground leading-tight">
                  {item.label}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground truncate">
                  {item.sub}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Today's Revenue KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-4">
          <p className="text-[11px] font-medium text-muted-foreground">
            {lang === "te" ? "నేటి మొత్తం కలెక్షన్" : "Today's Total Collection"}
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-ink tabular-nums">
            {formatINR(kpis.todayTotal)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            {kpis.totalPatients} {lang === "te" ? "మొత్తం రోగులు" : "total patients"} · {kpis.activeIpCount} {lang === "te" ? "IP అడ్మిట్" : "IP admitted"}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-4">
          <p className="text-[11px] font-medium text-muted-foreground">
            {lang === "te" ? "OP కన్సల్టేషన్" : "OP Consultation"}
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-teal dark:text-[#7ad1d0] tabular-nums">
            {formatINR(kpis.opTotal)}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-4">
          <p className="text-[11px] font-medium text-muted-foreground">
            {lang === "te" ? "ల్యాబొరేటరీ" : "Laboratory"}
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-teal-mid dark:text-[#7ad1d0] tabular-nums">
            {formatINR(kpis.labTotal)}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-orange bg-card px-4 py-4">
          <p className="text-[11px] font-medium text-muted-foreground">
            {lang === "te" ? "ఫార్మసీ" : "Pharmacy"}
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">
            {formatINR(kpis.pharmacyTotal)}
          </p>
        </div>
      </div>

      {/* Revenue Chart + Payment Split & Low Stock */}
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle>7-Day Collection by Department</CardTitle>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-brand-teal" /> OP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#3e8584]" /> Lab
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-brand-orange" /> Pharmacy
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7e7" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "#515151" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#515151" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val) => formatINRStrict(Number(val ?? 0))}
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid #e4e7e7",
                      fontSize: 12,
                      boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                    }}
                  />
                  <Bar dataKey="op" name="OP" stackId="a" fill="#17504f" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="lab" name="Lab" stackId="a" fill="#3e8584" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="pharmacy" name="Pharmacy" stackId="a" fill="#e24b0e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Today by Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {[
                { label: "Cash", amount: paymentSplit.cash, dot: "bg-brand-teal" },
                { label: "UPI", amount: paymentSplit.upi, dot: "bg-brand-teal-mid" },
                { label: "Card", amount: paymentSplit.card, dot: "bg-brand-graphite" },
                { label: "Pending", amount: paymentSplit.pending, dot: "bg-brand-orange" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0 last:pb-0"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span className={`h-2 w-2 rounded-full ${row.dot}`} />
                    {row.label}
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatINRStrict(row.amount)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-brand-orange" />
                Low Stock Alert
              </CardTitle>
              <Link href="/admin/manage" className="text-[11px] font-medium text-brand-teal hover:underline">
                Manage
              </Link>
            </CardHeader>
            <CardContent>
              {lowStockMeds.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  All medicines are comfortably stocked.
                </p>
              ) : (
                <ul className="divide-y divide-border/70 text-xs">
                  {lowStockMeds.slice(0, 5).map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-2">
                      <span className="truncate font-medium text-foreground">
                        {m.name} ({m.form})
                      </span>
                      <span className="font-semibold text-brand-orange tabular-nums shrink-0">
                        {m.stock_qty} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Bills Audit Ledger */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle>Recent Bills Ledger</CardTitle>
        </CardHeader>
        <ul className="divide-y divide-border sm:hidden">
          {recentBills.map((b) => (
            <li key={b.id} className="p-4 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono font-semibold">{b.bill_number}</p>
                  {b.patients && (
                    <p className="text-sm font-medium text-foreground truncate mt-0.5">
                      #{b.patients.ref_no} · {b.patients.name}
                    </p>
                  )}
                </div>
                <span className="text-sm font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <BillTypeBadge type={b.bill_type} />
                  <PaymentStatusBadge status={b.payment_status} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link>
                  </Button>
                  {b.payment_status !== "void" && (
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setVoidTarget(b)}>
                      <Ban className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bill No</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentBills.map((b) => (
              <TableRow key={b.id}>
                <TableCell>
                  <Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">
                    {b.bill_number}
                  </Link>
                </TableCell>
                <TableCell>
                  {b.patients && (
                    <div className="flex items-center gap-2">
                      <RefNoPill refNo={b.patients.ref_no} />
                      <span className="text-sm font-medium">{b.patients.name}</span>
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <BillTypeBadge type={b.bill_type} />
                </TableCell>
                <TableCell className="text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(b.created_at)}
                </TableCell>
                <TableCell>
                  <PaymentStatusBadge status={b.payment_status} />
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatINRStrict(b.grand_total)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/print/bill/${b.id}`}>
                        <Printer className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {b.payment_status !== "void" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Void bill"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => setVoidTarget(b)}
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      </Card>

      {/* Void Bill Confirmation Dialog */}
      <Dialog open={Boolean(voidTarget)} onOpenChange={(o) => !o && setVoidTarget(null)}>
        <DialogContent onClose={() => setVoidTarget(null)}>
          <DialogHeader>
            <DialogTitle>Void Bill {voidTarget?.bill_number}</DialogTitle>
            <DialogDescription>
              Bills are never permanently deleted. Voiding preserves the audit trail and restores pharmacy stock if applicable.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleVoidBill} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="void-reason">Reason for voiding *</Label>
              <Input
                id="void-reason"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g. Duplicate entry / patient cancelled"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVoidTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={voiding}>
                {voiding && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Void
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
