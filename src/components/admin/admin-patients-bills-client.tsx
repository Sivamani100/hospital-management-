"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Download,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { downloadCsv } from "@/lib/csv";
import { formatDate, formatDateTime, formatINRStrict, GENDER_LABELS } from "@/lib/utils";
import type { Patient } from "@/types/hospital";

export interface LedgerBillRow {
  id: string;
  bill_number: string;
  bill_type: string;
  grand_total: number;
  refunded_amount: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
  patients: { ref_no: string; name: string; phone: string } | null;
}

export function AdminPatientsBillsClient({
  bills,
  patients,
  initialQuery = "",
}: {
  bills: LedgerBillRow[];
  patients: Patient[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [billQuery, setBillQuery] = React.useState(initialQuery);
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [patQuery, setPatQuery] = React.useState(initialQuery);

  // Void dialog
  const [voidTarget, setVoidTarget] = React.useState<LedgerBillRow | null>(null);
  const [voidReason, setVoidReason] = React.useState("");

  // Refund dialog
  const [refundTarget, setRefundTarget] = React.useState<LedgerBillRow | null>(null);
  const [refundAmt, setRefundAmt] = React.useState("");
  const [refundMethod, setRefundMethod] = React.useState<"cash" | "upi" | "card">("cash");
  const [refundReason, setRefundReason] = React.useState("");

  // Split payment dialog
  const [splitTarget, setSplitTarget] = React.useState<LedgerBillRow | null>(null);
  const [splitCash, setSplitCash] = React.useState("");
  const [splitUpi, setSplitUpi] = React.useState("");
  const [splitCard, setSplitCard] = React.useState("");

  const [busy, setBusy] = React.useState(false);

  const filteredBills = bills.filter((b) => {
    if (typeFilter !== "all" && b.bill_type !== typeFilter) return false;
    if (statusFilter !== "all" && b.payment_status !== statusFilter) return false;
    const term = billQuery.trim().toLowerCase();
    if (!term) return true;
    return (
      b.bill_number.toLowerCase().includes(term) ||
      b.patients?.ref_no.toLowerCase().includes(term) ||
      b.patients?.name.toLowerCase().includes(term) ||
      b.patients?.phone.toLowerCase().includes(term)
    );
  });

  const filteredPatients = patients.filter((p) => {
    const term = patQuery.trim().toLowerCase();
    if (!term) return true;
    return (
      p.ref_no.toLowerCase().includes(term) ||
      p.name.toLowerCase().includes(term) ||
      p.phone.toLowerCase().includes(term)
    );
  });

  const handleVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    setBusy(true);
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
      setBusy(false);
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("refund_bill", {
        p_bill_id: refundTarget.id,
        p_amount: Number(refundAmt),
        p_method: refundMethod,
        p_reason: refundReason.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Refund of ${formatINRStrict(refundAmt)} recorded`);
      setRefundTarget(null);
      setRefundAmt("");
      setRefundReason("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleSplitPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!splitTarget) return;
    const pays = [
      { payment_method: "cash", amount: Number(splitCash) || 0 },
      { payment_method: "upi", amount: Number(splitUpi) || 0 },
      { payment_method: "card", amount: Number(splitCard) || 0 },
    ].filter((x) => x.amount > 0);
    if (pays.length === 0) {
      toast.error("Enter at least one payment amount");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("record_split_payment", {
        p_bill_id: splitTarget.id,
        p_payments: pays,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Payment collected for ${splitTarget.bill_number}`);
      setSplitTarget(null);
      setSplitCash("");
      setSplitUpi("");
      setSplitCard("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Tabs defaultValue="bills">
      <TabsList>
        <TabsTrigger value="bills">All Bills Ledger ({bills.length})</TabsTrigger>
        <TabsTrigger value="patients">Patient Directory ({patients.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="bills" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={billQuery}
              onChange={(e) => setBillQuery(e.target.value)}
              placeholder="Search bill no, Ref No, patient, or phone..."
              className="pl-9 bg-card"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-32 h-9">
              <option value="all">All Depts</option>
              <option value="op">OP Fee</option>
              <option value="lab">Lab Bill</option>
              <option value="pharmacy">Pharmacy</option>
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-32 h-9">
              <option value="all">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="void">Voided</option>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadCsv(
                  "swetha-bills-ledger.csv",
                  ["Bill No", "Type", "Ref No", "Patient", "Date", "Status", "Method", "Total", "Refunded"],
                  filteredBills.map((b) => [
                    b.bill_number, b.bill_type, b.patients?.ref_no, b.patients?.name,
                    b.created_at, b.payment_status, b.payment_method, b.grand_total, b.refunded_amount,
                  ])
                )
              }
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        <Card className="overflow-hidden">
          <ul className="divide-y divide-border sm:hidden">
            {filteredBills.map((b) => (
              <li key={b.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/print/bill/${b.id}`} className="font-mono font-semibold text-brand-teal hover:underline">{b.bill_number}</Link>
                    {b.patients && (
                      <Link href={`/admin/patients/${b.patients.ref_no}`} className="text-sm font-medium text-foreground truncate block mt-0.5">
                        #{b.patients.ref_no} · {b.patients.name}
                      </Link>
                    )}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <BillTypeBadge type={b.bill_type} />
                  <PaymentStatusBadge status={b.payment_status} />
                  {Number(b.refunded_amount) > 0 && (
                    <span className="text-[10px] text-brand-orange tabular-nums">Ref: {formatINRStrict(b.refunded_amount)}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link>
                  </Button>
                  {b.payment_status === "pending" && (
                    <Button variant="default" size="sm" onClick={() => { setSplitTarget(b); setSplitCash(String(b.grand_total)); }}>
                      <Wallet className="h-3.5 w-3.5" /> Collect
                    </Button>
                  )}
                  {b.payment_status === "paid" && Number(b.refunded_amount) < Number(b.grand_total) && (
                    <Button variant="outline" size="sm" onClick={() => { setRefundTarget(b); setRefundAmt(String(Number(b.grand_total) - Number(b.refunded_amount))); }}>
                      <RotateCcw className="h-3.5 w-3.5 text-brand-orange" /> Refund
                    </Button>
                  )}
                  {b.payment_status !== "void" && (
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setVoidTarget(b)}>
                      <Ban className="h-3.5 w-3.5" />
                    </Button>
                  )}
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
                <TableHead>Dept</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBills.map((b) => (
                <TableRow key={b.id}>
                  <TableCell><Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">{b.bill_number}</Link></TableCell>
                  <TableCell>
                    {b.patients && (
                      <Link href={`/admin/patients/${b.patients.ref_no}`} className="flex items-center gap-2 hover:text-brand-teal">
                        <RefNoPill refNo={b.patients.ref_no} />
                        <span className="text-xs font-medium">{b.patients.name}</span>
                      </Link>
                    )}
                  </TableCell>
                  <TableCell><BillTypeBadge type={b.bill_type} /></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                    {formatDateTime(b.created_at)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={b.payment_status} />
                    {Number(b.refunded_amount) > 0 && (
                      <p className="mt-0.5 text-[10px] text-brand-orange tabular-nums">
                        Refunded {formatINRStrict(b.refunded_amount)}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-xs font-semibold tabular-nums">
                    {formatINRStrict(b.grand_total)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="outline" size="icon-sm" title="Print bill">
                        <Link href={`/print/bill/${b.id}`}>
                          <Printer className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      {b.payment_status === "pending" && (
                        <Button
                          variant="outline"
                          size="icon-sm"
                          title="Split / Collect Payment"
                          onClick={() => {
                            setSplitTarget(b);
                            setSplitCash(String(b.grand_total));
                          }}
                        >
                          <Wallet className="h-3.5 w-3.5 text-brand-teal" />
                        </Button>
                      )}
                      {b.payment_status === "paid" && Number(b.refunded_amount) < Number(b.grand_total) && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Issue Refund"
                          onClick={() => {
                            setRefundTarget(b);
                            setRefundAmt(String(Number(b.grand_total) - Number(b.refunded_amount)));
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-brand-orange" />
                        </Button>
                      )}
                      {b.payment_status !== "void" && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Void Bill"
                          className="hover:text-destructive"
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
      </TabsContent>

      <TabsContent value="patients" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={patQuery}
              onChange={(e) => setPatQuery(e.target.value)}
              placeholder="Search patient Ref No, name, or phone..."
              className="pl-9 bg-card"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsv(
                "swetha-patients.csv",
                ["Ref No", "Name", "Gender", "Age", "Phone", "Address", "Registered"],
                filteredPatients.map((p) => [
                  p.ref_no, p.name, p.gender, p.age, p.phone, p.address, p.created_at,
                ])
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export Patients CSV
          </Button>
        </div>

        <Card className="overflow-hidden">
          <ul className="divide-y divide-border sm:hidden">
            {filteredPatients.map((p) => (
              <li key={p.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <RefNoPill refNo={p.ref_no} />
                    <span className="font-semibold text-sm truncate">{p.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {p.age} · {GENDER_LABELS[p.gender]} · {p.phone}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href={`/admin/patients/${p.ref_no}`}>Chart</Link>
                </Button>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ref No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Age / Sex</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="hidden md:table-cell">Registered</TableHead>
                <TableHead className="text-right">Profile</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPatients.map((p) => (
                <TableRow key={p.id}>
                  <TableCell><RefNoPill refNo={p.ref_no} /></TableCell>
                  <TableCell className="font-medium text-sm">{p.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {p.age} · {GENDER_LABELS[p.gender]}
                  </TableCell>
                  <TableCell className="text-xs tabular-nums">{p.phone}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                    {formatDate(p.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/patients/${p.ref_no}`}>Open Chart</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </Card>
      </TabsContent>

      {/* Split Payment Dialog */}
      <Dialog open={Boolean(splitTarget)} onOpenChange={(o) => !o && setSplitTarget(null)}>
        <DialogContent onClose={() => setSplitTarget(null)}>
          <DialogHeader>
            <DialogTitle>Collect Payment — {splitTarget?.bill_number}</DialogTitle>
            <DialogDescription>
              Split across Cash, UPI, and Card. Bill auto-marks Paid once total covers {splitTarget ? formatINRStrict(splitTarget.grand_total) : ""}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSplitPay} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Cash (₹)</Label>
                <Input type="number" step="0.01" min={0} value={splitCash} onChange={(e) => setSplitCash(e.target.value)} className="tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label>UPI (₹)</Label>
                <Input type="number" step="0.01" min={0} value={splitUpi} onChange={(e) => setSplitUpi(e.target.value)} className="tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label>Card (₹)</Label>
                <Input type="number" step="0.01" min={0} value={splitCard} onChange={(e) => setSplitCard(e.target.value)} className="tabular-nums" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSplitTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Record Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={Boolean(refundTarget)} onOpenChange={(o) => !o && setRefundTarget(null)}>
        <DialogContent onClose={() => setRefundTarget(null)}>
          <DialogHeader>
            <DialogTitle>Issue Refund — {refundTarget?.bill_number}</DialogTitle>
            <DialogDescription>
              Recorded directly in payment ledger and daily P&amp;L.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRefund} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Refund Amount (₹) *</Label>
                <Input type="number" step="0.01" min={0.01} value={refundAmt} onChange={(e) => setRefundAmt(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Refund Mode</Label>
                <Select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value as typeof refundMethod)}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="e.g. Test cancelled by doctor" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>Cancel</Button>
              <Button type="submit" variant="orange" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Refund
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Void Dialog */}
      <Dialog open={Boolean(voidTarget)} onOpenChange={(o) => !o && setVoidTarget(null)}>
        <DialogContent onClose={() => setVoidTarget(null)}>
          <DialogHeader>
            <DialogTitle>Void Bill {voidTarget?.bill_number}</DialogTitle>
            <DialogDescription>
              Audit-safe cancellation; pharmacy stock is automatically restored.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleVoid} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Input value={voidReason} onChange={(e) => setVoidReason(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVoidTarget(null)}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Void
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
