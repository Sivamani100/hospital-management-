"use client";

import * as React from "react";
import { CheckCircle2, Download, PackagePlus, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/utils";
import type { Medicine, Supplier } from "@/types/hospital";

export function PharmacyReorderClient({
  lowStockMeds,
  suppliers,
}: {
  lowStockMeds: Medicine[];
  suppliers: Supplier[];
}) {
  const [supplierId, setSupplierId] = React.useState(suppliers[0]?.id ?? "");
  const [orderQtyMap, setOrderQtyMap] = React.useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const m of lowStockMeds) {
      map[m.id] = Math.max(m.reorder_level * 2 - m.stock_qty, 20);
    }
    return map;
  });

  const selectedSupplier = suppliers.find((s) => s.id === supplierId) ?? null;
  const totalUnits = lowStockMeds.reduce((s, m) => s + Math.max(0, Number(orderQtyMap[m.id] ?? 0)), 0);

  const handleExport = () => {
    downloadCsv(
      `swetha-po-${selectedSupplier ? selectedSupplier.name.toLowerCase().replace(/\s+/g, "-") : "all"}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Supplier", "Medicine", "Form", "Strength", "Generic", "Current Stock", "Reorder Level", "Order Qty", "Current Batch", "Expiry"],
      lowStockMeds.map((m) => [
        selectedSupplier?.name ?? "Unassigned",
        m.name,
        m.form,
        m.strength,
        m.generic_name,
        m.stock_qty,
        m.reorder_level,
        Math.max(0, Number(orderQtyMap[m.id] ?? 0)),
        m.batch_no,
        m.expiry_date ?? "",
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-64 bg-card">
            <option value="">Select Supplier for PO</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.phone ? `(${s.phone})` : ""}
              </option>
            ))}
          </Select>
          <Badge variant="orange">{lowStockMeds.length} items · {totalUnits} units</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={lowStockMeds.length === 0} onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print PO
          </Button>
          <Button size="sm" disabled={lowStockMeds.length === 0} onClick={handleExport}>
            <Download className="h-3.5 w-3.5" /> Export PO CSV
          </Button>
        </div>
      </div>

      {lowStockMeds.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-brand-teal mx-auto" />
            <p className="text-sm font-semibold">Inventory levels are healthy</p>
            <p className="text-xs text-muted-foreground">
              No active medicines are currently at or below their reorder threshold.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <PackagePlus className="h-4 w-4 text-brand-teal" />
              Purchase Reorder Worksheet
              {selectedSupplier && <span className="text-muted-foreground font-normal text-xs">— {selectedSupplier.name}</span>}
            </CardTitle>
          </CardHeader>

          {/* Mobile cards */}
          <div className="divide-y divide-border sm:hidden">
            {lowStockMeds.map((m) => (
              <div key={m.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{m.name} {m.strength}</p>
                    <p className="text-muted-foreground">{m.form} · {m.generic_name || "—"}</p>
                  </div>
                  <Badge variant={m.stock_qty === 0 ? "destructive" : "orange"}>{m.stock_qty} left</Badge>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Reorder level: <strong className="text-foreground">{m.reorder_level}</strong></span>
                  <label className="flex items-center gap-2">
                    Qty:
                    <Input
                      type="number"
                      min={0}
                      value={orderQtyMap[m.id] ?? 20}
                      onChange={(e) => setOrderQtyMap((prev) => ({ ...prev, [m.id]: Number(e.target.value) }))}
                      className="h-9 w-20 text-right tabular-nums"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Form</TableHead>
                  <TableHead className="hidden md:table-cell">Batch / Expiry</TableHead>
                  <TableHead className="text-right">In Stock</TableHead>
                  <TableHead className="text-right">Min Level</TableHead>
                  <TableHead className="text-right w-32">Order Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStockMeds.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <p className="text-xs font-semibold">{m.name} {m.strength}</p>
                      <p className="text-[11px] text-muted-foreground">{m.generic_name || m.manufacturer || "—"}</p>
                    </TableCell>
                    <TableCell><Badge variant="outline">{m.form}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                      {m.batch_no || "—"} · {m.expiry_date ? formatDate(m.expiry_date) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={m.stock_qty === 0 ? "destructive" : "orange"} className="tabular-nums">
                        {m.stock_qty}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{m.reorder_level}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        value={orderQtyMap[m.id] ?? 20}
                        onChange={(e) => setOrderQtyMap((prev) => ({ ...prev, [m.id]: Number(e.target.value) }))}
                        className="h-8 w-24 ml-auto text-right tabular-nums text-xs"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
