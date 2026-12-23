"use client";

import * as React from "react";
import Link from "next/link";
import { Calculator, Download, IndianRupee, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadCsv } from "@/lib/csv";
import { cn, formatINRStrict } from "@/lib/utils";

export interface GstSlabRow {
  gstPercent: number;
  itemCount: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  totalTax: number;
  grossTotal: number;
}

export interface DeptTaxRow {
  billType: string;
  billCount: number;
  subtotal: number;
  taxTotal: number;
  discount: number;
  refunds: number;
  netCollected: number;
}

export interface DoctorPayoutRow {
  doctorId: string;
  doctorName: string;
  specialization: string;
  unitFee: number;
  visits: number;
  grossRevenue: number;
}

export function AdminFinanceClient({
  rangeDays,
  gstSlabs,
  deptSummary,
  doctorPayouts,
}: {
  rangeDays: number;
  gstSlabs: GstSlabRow[];
  deptSummary: DeptTaxRow[];
  doctorPayouts: DoctorPayoutRow[];
}) {
  const [sharePctMap, setSharePctMap] = React.useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const d of doctorPayouts) init[d.doctorId] = 60;
    return init;
  });

  const totalTaxable = gstSlabs.reduce((s, r) => s + r.taxableValue, 0);
  const totalTax = gstSlabs.reduce((s, r) => s + r.totalTax, 0);
  const totalGross = gstSlabs.reduce((s, r) => s + r.grossTotal, 0);
  const totalRefunds = deptSummary.reduce((s, r) => s + r.refunds, 0);
  const totalNet = deptSummary.reduce((s, r) => s + r.netCollected, 0);

  const payoutRows = doctorPayouts.map((d) => {
    const pct = Math.min(100, Math.max(0, Number(sharePctMap[d.doctorId] ?? 60)));
    const doctorShare = (d.grossRevenue * pct) / 100;
    const hospitalRetained = d.grossRevenue - doctorShare;
    return { ...d, pct, doctorShare, hospitalRetained };
  });

  const totalDocGross = payoutRows.reduce((s, r) => s + r.grossRevenue, 0);
  const totalDocPayout = payoutRows.reduce((s, r) => s + r.doctorShare, 0);
  const totalHospitalRetained = payoutRows.reduce((s, r) => s + r.hospitalRetained, 0);

  const deptLabel = (t: string) =>
    t === "op" ? "OP Consultation" : t === "lab" ? "Laboratory" : t === "pharmacy" ? "Pharmacy" : t.toUpperCase();

  return (
    <div className="space-y-5">
      {/* Range Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-border bg-muted/50 p-1">
          {[7, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/admin/finance?days=${d}`}
              className={cn(
                "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                rangeDays === d
                  ? "bg-card text-foreground border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Last {d} days
            </Link>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Computed live from paid, non-void bills &amp; line-item GST rates.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Taxable Value</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-semibold tabular-nums">{formatINRStrict(totalTaxable)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Output GST (CGST + SGST)</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-brand-teal tabular-nums">{formatINRStrict(totalTax)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Refunds Deducted</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-brand-orange tabular-nums">{formatINRStrict(totalRefunds)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Net Collected</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-semibold tabular-nums">{formatINRStrict(totalNet)}</p>
        </div>
      </div>

      <Tabs defaultValue="gst">
        <TabsList>
          <TabsTrigger value="gst">
            <Receipt className="h-3.5 w-3.5" />
            GST Slab Summary
          </TabsTrigger>
          <TabsTrigger value="payouts">
            <Calculator className="h-3.5 w-3.5" />
            Doctor Payout Calculator
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gst" className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
              <div>
                <CardTitle>GST Slab Filing Register</CardTitle>
                <p className="text-xs text-muted-foreground">
                  50/50 CGST &amp; SGST split for intra-state filing across OP, Lab, and Pharmacy.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadCsv(
                    `swetha-gst-slabs-${rangeDays}d.csv`,
                    ["GST %", "Line Items", "Taxable Value", "CGST", "SGST", "Total Tax", "Gross Total"],
                    gstSlabs.map((r) => [
                      `${r.gstPercent}%`,
                      r.itemCount,
                      r.taxableValue.toFixed(2),
                      r.cgst.toFixed(2),
                      r.sgst.toFixed(2),
                      r.totalTax.toFixed(2),
                      r.grossTotal.toFixed(2),
                    ])
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </CardHeader>

            {/* Mobile cards */}
            <div className="divide-y divide-border sm:hidden">
              {gstSlabs.map((r) => (
                <div key={r.gstPercent} className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <Badge variant={r.gstPercent > 0 ? "default" : "outline"}>{r.gstPercent}% GST</Badge>
                    <span className="font-semibold tabular-nums">{formatINRStrict(r.grossTotal)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-muted-foreground">
                    <span>Items: <strong className="text-foreground tabular-nums">{r.itemCount}</strong></span>
                    <span>Taxable: <strong className="text-foreground tabular-nums">{formatINRStrict(r.taxableValue)}</strong></span>
                    <span>CGST: <strong className="text-foreground tabular-nums">{formatINRStrict(r.cgst)}</strong></span>
                    <span>SGST: <strong className="text-foreground tabular-nums">{formatINRStrict(r.sgst)}</strong></span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>GST Slab</TableHead>
                    <TableHead className="text-right">Line Items</TableHead>
                    <TableHead className="text-right">Taxable Value</TableHead>
                    <TableHead className="text-right">CGST</TableHead>
                    <TableHead className="text-right">SGST</TableHead>
                    <TableHead className="text-right">Total Tax</TableHead>
                    <TableHead className="text-right">Gross Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gstSlabs.map((r) => (
                    <TableRow key={r.gstPercent}>
                      <TableCell>
                        <Badge variant={r.gstPercent > 0 ? "default" : "outline"}>{r.gstPercent}% GST</Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{r.itemCount}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(r.taxableValue)}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(r.cgst)}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(r.sgst)}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs font-medium text-brand-teal">{formatINRStrict(r.totalTax)}</TableCell>
                      <TableCell className="text-right tabular-nums text-xs font-semibold">{formatINRStrict(r.grossTotal)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/40 font-semibold">
                    <TableCell className="text-xs">Total</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">
                      {gstSlabs.reduce((s, r) => s + r.itemCount, 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(totalTaxable)}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(totalTax / 2)}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(totalTax / 2)}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs text-brand-teal">{formatINRStrict(totalTax)}</TableCell>
                    <TableCell className="text-right tabular-nums text-xs">{formatINRStrict(totalGross)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle>Department Tax Reconciliation</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Bills</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Subtotal</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Discount</TableHead>
                  <TableHead className="text-right">Tax</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">Refunds</TableHead>
                  <TableHead className="text-right">Net Collected</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deptSummary.map((d) => (
                  <TableRow key={d.billType}>
                    <TableCell className="text-xs font-medium">{deptLabel(d.billType)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{d.billCount}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums hidden md:table-cell">{formatINRStrict(d.subtotal)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums hidden md:table-cell">{formatINRStrict(d.discount)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-brand-teal">{formatINRStrict(d.taxTotal)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-brand-orange hidden sm:table-cell">{formatINRStrict(d.refunds)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums font-semibold">{formatINRStrict(d.netCollected)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="payouts" className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3 space-y-0 pb-3 border-b border-border">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-brand-teal" />
                  Doctor Revenue Share Calculator
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Live consultation counts &amp; fees for the last {rangeDays} days. Adjust each doctor&apos;s share % before exporting payout sheet.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadCsv(
                    `swetha-doctor-payouts-${rangeDays}d.csv`,
                    ["Doctor", "Specialization", "Fee", "Visits", "Gross OP Revenue", "Share %", "Doctor Payout", "Hospital Retained"],
                    payoutRows.map((r) => [
                      r.doctorName,
                      r.specialization,
                      r.unitFee.toFixed(2),
                      r.visits,
                      r.grossRevenue.toFixed(2),
                      r.pct,
                      r.doctorShare.toFixed(2),
                      r.hospitalRetained.toFixed(2),
                    ])
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                Export Payout CSV
              </Button>
            </CardHeader>

            {/* Mobile cards */}
            <div className="divide-y divide-border sm:hidden">
              {payoutRows.map((r) => (
                <div key={r.doctorId} className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{r.doctorName}</p>
                      <p className="text-muted-foreground">{r.specialization} · {r.visits} visits</p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatINRStrict(r.grossRevenue)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-muted-foreground flex items-center gap-2">
                      Share %
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={sharePctMap[r.doctorId] ?? 60}
                        onChange={(e) =>
                          setSharePctMap((prev) => ({
                            ...prev,
                            [r.doctorId]: Number(e.target.value),
                          }))
                        }
                        className="h-9 w-20 tabular-nums"
                      />
                    </label>
                    <div className="text-right">
                      <p className="text-[11px] text-muted-foreground">Payout</p>
                      <p className="font-semibold text-brand-teal tabular-nums">{formatINRStrict(r.doctorShare)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Doctor</TableHead>
                    <TableHead className="text-right">Unit Fee</TableHead>
                    <TableHead className="text-right">Visits</TableHead>
                    <TableHead className="text-right">Gross Revenue</TableHead>
                    <TableHead className="text-right w-28">Share %</TableHead>
                    <TableHead className="text-right">Doctor Payout</TableHead>
                    <TableHead className="text-right">Hospital Share</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payoutRows.map((r) => (
                    <TableRow key={r.doctorId}>
                      <TableCell>
                        <p className="text-xs font-semibold">{r.doctorName}</p>
                        <p className="text-[11px] text-muted-foreground">{r.specialization}</p>
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums">{formatINRStrict(r.unitFee)}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums font-medium">{r.visits}</TableCell>
                      <TableCell className="text-right text-xs tabular-nums font-semibold">{formatINRStrict(r.grossRevenue)}</TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={sharePctMap[r.doctorId] ?? 60}
                          onChange={(e) =>
                            setSharePctMap((prev) => ({
                              ...prev,
                              [r.doctorId]: Number(e.target.value),
                            }))
                          }
                          className="h-8 w-20 ml-auto text-right tabular-nums text-xs"
                        />
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums font-semibold text-brand-teal">
                        {formatINRStrict(r.doctorShare)}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                        {formatINRStrict(r.hospitalRetained)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/40 font-semibold">
                    <TableCell colSpan={2} className="text-xs">Total</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {payoutRows.reduce((s, r) => s + r.visits, 0)}
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{formatINRStrict(totalDocGross)}</TableCell>
                    <TableCell />
                    <TableCell className="text-right text-xs tabular-nums text-brand-teal">{formatINRStrict(totalDocPayout)}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{formatINRStrict(totalHospitalRetained)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </Card>

          <Card>
            <CardContent className="p-4 text-xs text-muted-foreground">
              Note: Share percentages above run as a live payout worksheet and are exported in your CSV. They do not overwrite billing records or ledger balances.
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
