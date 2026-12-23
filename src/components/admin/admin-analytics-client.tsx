"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  IndianRupee,
  Loader2,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadCsv } from "@/lib/csv";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { formatDate, formatINR, formatINRStrict } from "@/lib/utils";
import type { HospitalExpense } from "@/types/hospital";

export interface DoctorRevenueRow {
  doctorName: string;
  visits: number;
  revenue: number;
}

export interface TopItemRow {
  name: string;
  code: string;
  qty: number;
  revenue: number;
}

export interface PnLPoint {
  date: string;
  revenue: number;
  expenses: number;
}

export function AdminAnalyticsClient({
  rangeDays,
  totals,
  pnlSeries,
  doctorRevenue,
  topLabTests,
  topMedicines,
  paymentSplit,
  expenses,
}: {
  rangeDays: number;
  totals: {
    revenue: number;
    refunds: number;
    expenses: number;
    op: number;
    lab: number;
    pharmacy: number;
    netProfit: number;
  };
  pnlSeries: PnLPoint[];
  doctorRevenue: DoctorRevenueRow[];
  topLabTests: TopItemRow[];
  topMedicines: TopItemRow[];
  paymentSplit: { cash: number; upi: number; card: number; insurance: number };
  expenses: HospitalExpense[];
}) {
  const router = useRouter();
  const [expenseOpen, setExpenseOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [expDate, setExpDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [expCat, setExpCat] = React.useState<string>("utilities");
  const [expTitle, setExpTitle] = React.useState("");
  const [expVendor, setExpVendor] = React.useState("");
  const [expAmount, setExpAmount] = React.useState("");
  const [expMethod, setExpMethod] = React.useState("cash");
  const [expRef, setExpRef] = React.useState("");
  const [expNotes, setExpNotes] = React.useState("");

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount || Number(expAmount) <= 0) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("hospital_expenses").insert({
        expense_date: expDate,
        category: expCat,
        title: expTitle.trim(),
        vendor: expVendor.trim(),
        amount: Number(expAmount),
        payment_method: expMethod,
        reference_no: expRef.trim(),
        notes: expNotes.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Expense recorded");
      setExpenseOpen(false);
      setExpTitle("");
      setExpVendor("");
      setExpAmount("");
      setExpRef("");
      setExpNotes("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("hospital_expenses").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Expense removed");
    router.refresh();
  };

  const exportPnL = () => {
    downloadCsv(
      `swetha-pnl-${rangeDays}d.csv`,
      ["Date", "Revenue (INR)", "Expenses (INR)", "Net (INR)"],
      pnlSeries.map((p) => [p.date, p.revenue, p.expenses, p.revenue - p.expenses])
    );
  };

  const exportExpenses = () => {
    downloadCsv(
      `swetha-expenses-${rangeDays}d.csv`,
      ["Date", "Category", "Title", "Vendor", "Method", "Reference", "Amount (INR)"],
      expenses.map((x) => [
        x.expense_date,
        x.category,
        x.title,
        x.vendor,
        x.payment_method,
        x.reference_no,
        x.amount,
      ])
    );
  };

  const margin = totals.revenue > 0 ? ((totals.netProfit / totals.revenue) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      {/* Range Selector + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-muted/60 p-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => router.push(`/admin/analytics?days=${d}`)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                rangeDays === d
                  ? "bg-white text-foreground border border-border/80"
                  : "text-muted-foreground hover:text-foreground border border-transparent"
              }`}
            >
              Last {d} days
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportPnL}>
            <Download className="h-3.5 w-3.5" />
            Export P&amp;L CSV
          </Button>
          <Button size="sm" onClick={() => setExpenseOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Record Expense
          </Button>
        </div>
      </div>

      {/* P&L KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Gross Revenue</p>
          <p className="mt-1.5 text-xl font-semibold text-brand-ink tabular-nums">
            {formatINR(totals.revenue)}
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
            OP {formatINR(totals.op)} · Lab {formatINR(totals.lab)} · Phm {formatINR(totals.pharmacy)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Refunds</p>
          <p className="mt-1.5 text-xl font-semibold text-brand-orange tabular-nums">
            {formatINR(totals.refunds)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Operating Expenses</p>
          <p className="mt-1.5 text-xl font-semibold text-destructive tabular-nums">
            {formatINR(totals.expenses)}
          </p>
        </div>
        <div className="rounded-lg border border-brand-teal/25 bg-brand-teal-soft/50 p-4">
          <p className="text-[11px] font-medium text-brand-teal flex items-center gap-1">
            {totals.netProfit >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-destructive" />
            )}
            Net Profit ({margin}%)
          </p>
          <p
            className={`mt-1.5 text-xl font-semibold tabular-nums ${
              totals.netProfit >= 0 ? "text-brand-teal" : "text-destructive"
            }`}
          >
            {formatINR(totals.netProfit)}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-lg border border-border bg-white p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Payment Mix</p>
          <div className="mt-1.5 space-y-0.5 text-[11px] tabular-nums">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cash</span>
              <span className="font-medium">{formatINR(paymentSplit.cash)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">UPI</span>
              <span className="font-medium">{formatINR(paymentSplit.upi)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Card/Ins</span>
              <span className="font-medium">{formatINR(paymentSplit.card + paymentSplit.insurance)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue vs Expense Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Revenue vs Expenses ({rangeDays} Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pnlSeries} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7e7" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#515151" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#515151" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(v) => formatINRStrict(Number(v ?? 0))}
                  contentStyle={{ borderRadius: 8, border: "1px solid #e4e7e7", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#17504f" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#e24b0e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Doctor Revenue + Top Lab Tests + Top Medicines */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Revenue by Doctor</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor</TableHead>
                <TableHead className="text-right">Visits</TableHead>
                <TableHead className="text-right">Fee Sum</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctorRevenue.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-xs text-muted-foreground">
                    No consultations in range.
                  </TableCell>
                </TableRow>
              ) : (
                doctorRevenue.map((d) => (
                  <TableRow key={d.doctorName}>
                    <TableCell className="text-xs font-medium">{d.doctorName}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{d.visits}</TableCell>
                    <TableCell className="text-right text-xs font-semibold tabular-nums">
                      {formatINR(d.revenue)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Top Lab Tests</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Sales</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topLabTests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-xs text-muted-foreground">
                    No lab tests billed yet.
                  </TableCell>
                </TableRow>
              ) : (
                topLabTests.map((t) => (
                  <TableRow key={t.name}>
                    <TableCell className="text-xs">
                      <span className="font-mono font-semibold mr-1.5">{t.code}</span>
                      <span className="text-muted-foreground">{t.name}</span>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{t.qty}</TableCell>
                    <TableCell className="text-right text-xs font-semibold tabular-nums">
                      {formatINR(t.revenue)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Top Medicines</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Sales</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topMedicines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-xs text-muted-foreground">
                    No medicines dispensed yet.
                  </TableCell>
                </TableRow>
              ) : (
                topMedicines.map((m) => (
                  <TableRow key={m.name}>
                    <TableCell className="text-xs font-medium">{m.name}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{m.qty}</TableCell>
                    <TableCell className="text-right text-xs font-semibold tabular-nums">
                      {formatINR(m.revenue)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Operating Expenses Ledger */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
          <CardTitle className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-brand-orange" />
            Operating Expenses ({expenses.length})
          </CardTitle>
          <Button variant="outline" size="sm" onClick={exportExpenses}>
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="hidden sm:table-cell">Vendor</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-xs text-muted-foreground">
                  No operating expenses recorded in this period.
                </TableCell>
              </TableRow>
            ) : (
              expenses.map((x) => (
                <TableRow key={x.id}>
                  <TableCell className="text-xs tabular-nums text-muted-foreground">
                    {formatDate(x.expense_date)}
                  </TableCell>
                  <TableCell className="text-xs font-medium">{x.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {x.category.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                    {x.vendor || "—"}
                  </TableCell>
                  <TableCell className="text-xs uppercase text-muted-foreground">
                    {x.payment_method}
                  </TableCell>
                  <TableCell className="text-right text-xs font-semibold text-destructive tabular-nums">
                    {formatINRStrict(x.amount)}
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(x.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                      aria-label="Delete expense"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Record Expense Dialog */}
      <Dialog open={expenseOpen} onOpenChange={setExpenseOpen}>
        <DialogContent onClose={() => setExpenseOpen(false)}>
          <DialogHeader>
            <DialogTitle>Record Operating Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select value={expCat} onChange={(e) => setExpCat(e.target.value)}>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Title / Description *</Label>
              <Input value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="e.g. Monthly Electricity Bill" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Amount (₹) *</Label>
                <Input type="number" step="0.01" min={0.01} value={expAmount} onChange={(e) => setExpAmount(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Mode</Label>
                <Select value={expMethod} onChange={(e) => setExpMethod(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="bank">Bank Transfer</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Vendor</Label>
                <Input value={expVendor} onChange={(e) => setExpVendor(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Ref / Invoice No</Label>
                <Input value={expRef} onChange={(e) => setExpRef(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input value={expNotes} onChange={(e) => setExpNotes(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setExpenseOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Expense
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
