"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownLeft,
  Download,
  History,
  Loader2,
  PackagePlus,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadCsv } from "@/lib/csv";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { isExpired, isExpiringSoon, MEDICINE_FORMS } from "@/lib/constants";
import { cn, formatDate, formatDateTime, formatINRStrict, getISTDateStr } from "@/lib/utils";
import type { Medicine, MedicineStockMovement, Supplier } from "@/types/hospital";

export type MovementRow = MedicineStockMovement & {
  medicines: { name: string; form: string } | null;
  suppliers: { name: string } | null;
};

export function PharmacyInventoryClient({
  medicines,
  suppliers,
  movements,
}: {
  medicines: Medicine[];
  suppliers: Supplier[];
  movements: MovementRow[];
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "low" | "expiring" | "expired">("all");

  // GRN Receive dialog
  const [grnMed, setGrnMed] = React.useState<Medicine | null>(null);
  const [grnQty, setGrnQty] = React.useState("50");
  const [grnBatch, setGrnBatch] = React.useState("");
  const [grnExpiry, setGrnExpiry] = React.useState("");
  const [grnCost, setGrnCost] = React.useState("");
  const [grnSupplier, setGrnSupplier] = React.useState(suppliers[0]?.id ?? "");
  const [saving, setSaving] = React.useState(false);

  // Adjustment dialog
  const [adjMed, setAdjMed] = React.useState<Medicine | null>(null);
  const [adjChange, setAdjChange] = React.useState("");
  const [adjType, setAdjType] = React.useState<"adjustment" | "expired_writeoff">("adjustment");
  const [adjReason, setAdjReason] = React.useState("");

  // Add New Medicine / Tablet / Syrup dialog
  const [newOpen, setNewOpen] = React.useState(false);
  const [newMed, setNewMed] = React.useState({
    name: "",
    generic_name: "",
    form: "TAB",
    strength: "",
    manufacturer: "",
    mrp: "",
    gst_percent: "12",
    stock_qty: "50",
    reorder_level: "10",
    batch_no: "",
    expiry_date: "",
  });

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMed.name.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("medicines").insert({
        name: newMed.name.trim(),
        generic_name: newMed.generic_name.trim(),
        form: newMed.form,
        strength: newMed.strength.trim(),
        manufacturer: newMed.manufacturer.trim(),
        mrp: Number(newMed.mrp) || 0,
        gst_percent: Number(newMed.gst_percent) || 12,
        stock_qty: Number(newMed.stock_qty) || 0,
        reorder_level: Number(newMed.reorder_level) || 10,
        batch_no: newMed.batch_no.trim(),
        expiry_date: newMed.expiry_date || null,
        is_active: true,
      });
      if (error) {
        toast.error(
          error.code === "42501"
            ? "Permission blocked: run Migration 0010 in Supabase SQL Editor so pharmacists can add new medicines."
            : error.message
        );
        return;
      }
      toast.success(`Added ${newMed.name.trim()} (${newMed.form})`);
      setNewOpen(false);
      setNewMed({
        name: "",
        generic_name: "",
        form: "TAB",
        strength: "",
        manufacturer: "",
        mrp: "",
        gst_percent: "12",
        stock_qty: "50",
        reorder_level: "10",
        batch_no: "",
        expiry_date: "",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const lowCount = medicines.filter((m) => m.stock_qty <= m.reorder_level).length;
  const expiringCount = medicines.filter((m) => isExpiringSoon(m.expiry_date, 90)).length;
  const expiredCount = medicines.filter((m) => isExpired(m.expiry_date)).length;

  const filtered = medicines.filter((m) => {
    if (filter === "low" && m.stock_qty > m.reorder_level) return false;
    if (filter === "expiring" && !isExpiringSoon(m.expiry_date, 90)) return false;
    if (filter === "expired" && !isExpired(m.expiry_date)) return false;
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return (
      m.name.toLowerCase().includes(term) ||
      m.generic_name.toLowerCase().includes(term) ||
      m.batch_no.toLowerCase().includes(term)
    );
  });

  const handleGrnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grnMed) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("receive_pharmacy_stock", {
        p_medicine_id: grnMed.id,
        p_qty: Number(grnQty),
        p_batch_no: grnBatch.trim() || undefined,
        p_expiry_date: grnExpiry || undefined,
        p_unit_cost: grnCost ? Number(grnCost) : undefined,
        p_supplier_id: grnSupplier || undefined,
        p_reason: "GRN Stock Receive",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Added +${grnQty} units of ${grnMed.name}`);
      setGrnMed(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjMed || !adjReason.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("adjust_pharmacy_stock", {
        p_medicine_id: adjMed.id,
        p_qty_change: Number(adjChange),
        p_movement_type: adjType,
        p_reason: adjReason.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Adjusted stock for ${adjMed.name}`);
      setAdjMed(null);
      setAdjChange("");
      setAdjReason("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `swetha-pharmacy-stock-${getISTDateStr()}.csv`,
      ["Name", "Form", "Strength", "Generic", "Batch", "Expiry", "MRP", "GST%", "Stock", "Reorder Level"],
      filtered.map((m) => [
        m.name, m.form, m.strength, m.generic_name, m.batch_no,
        m.expiry_date, m.mrp, m.gst_percent, m.stock_qty, m.reorder_level,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Total SKUs</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums">{medicines.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Low Stock</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">{lowCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Expiring (&lt;90d)</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">{expiringCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">Expired</p>
          <p className="mt-1.5 text-2xl font-semibold text-destructive tabular-nums">{expiredCount}</p>
        </div>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Inventory &amp; GRN ({medicines.length})</TabsTrigger>
          <TabsTrigger value="movements">
            <History className="h-3.5 w-3.5" />
            Stock Ledger ({movements.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stock" className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search medicine, generic, or batch..."
                className="pl-9 bg-card"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5">
                {[
                  { id: "all", label: "All" },
                  { id: "low", label: `Low (${lowCount})` },
                  { id: "expiring", label: `Exp Soon (${expiringCount})` },
                  { id: "expired", label: `Expired (${expiredCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as typeof filter)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer",
                      filter === tab.id
                        ? "bg-card text-foreground border border-border/80"
                        : "text-muted-foreground hover:text-foreground border border-transparent"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={handleExportCsv}>
                <Download className="h-3.5 w-3.5" />
                {t(lang, "export_csv")}
              </Button>
              <Button size="sm" variant="orange" onClick={() => setNewOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                {t(lang, "add_medicine")}
              </Button>
            </div>
          </div>

          <Card className="overflow-hidden">
            <ul className="divide-y divide-border sm:hidden">
              {filtered.map((m) => {
                const expired = isExpired(m.expiry_date);
                const soon = isExpiringSoon(m.expiry_date, 90);
                const low = m.stock_qty <= m.reorder_level;
                return (
                  <li key={m.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="font-mono text-[10px]">{m.form}</Badge>
                          <span className="font-semibold text-sm truncate">{m.name}</span>
                        </div>
                        <p className="text-muted-foreground mt-0.5 tabular-nums">
                          MRP {formatINRStrict(m.mrp)} · Exp{" "}
                          <span className={expired ? "font-semibold text-destructive" : soon ? "font-semibold text-brand-orange" : ""}>
                            {m.expiry_date ? formatDate(m.expiry_date) : "—"}
                          </span>
                        </p>
                      </div>
                      <span className={cn("font-mono font-semibold text-sm tabular-nums shrink-0", low ? "text-brand-orange" : "text-foreground")}>
                        {m.stock_qty} left
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => { setGrnMed(m); setGrnBatch(m.batch_no); setGrnExpiry(m.expiry_date ?? ""); }}>
                        <PackagePlus className="h-3.5 w-3.5" /> GRN Stock In
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setAdjMed(m)}>
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Batch / Expiry</TableHead>
                  <TableHead className="text-right">MRP</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((m) => {
                  const expired = isExpired(m.expiry_date);
                  const soon = isExpiringSoon(m.expiry_date, 90);
                  const low = m.stock_qty <= m.reorder_level;
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-[10px]">{m.form}</Badge>
                          <p className="font-medium text-sm">{m.name}</p>
                          <span className="text-xs text-muted-foreground">{m.strength}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{m.generic_name}</p>
                      </TableCell>
                      <TableCell className="text-xs tabular-nums">
                        <p className="font-mono">{m.batch_no || "—"}</p>
                        <p
                          className={cn(
                            "text-[11px]",
                            expired
                              ? "font-semibold text-destructive"
                              : soon
                                ? "font-semibold text-brand-orange"
                                : "text-muted-foreground"
                          )}
                        >
                          {m.expiry_date ? formatDate(m.expiry_date) : "—"}
                          {expired && " (Expired)"}
                        </p>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-xs">
                        {formatINRStrict(m.mrp)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold text-sm",
                            low ? "text-brand-orange" : "text-foreground"
                          )}
                        >
                          {low && <AlertTriangle className="h-3.5 w-3.5" />}
                          {m.stock_qty}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setGrnMed(m);
                              setGrnBatch(m.batch_no);
                              setGrnExpiry(m.expiry_date ?? "");
                            }}
                          >
                            <PackagePlus className="h-3.5 w-3.5" />
                            GRN
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setAdjMed(m)}
                            title="Adjust stock"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="movements">
          <Card className="overflow-hidden">
            {movements.length === 0 ? (
              <CardContent className="p-8 text-center text-xs text-muted-foreground">
                No stock movements logged yet. Every pharmacy sale, GRN receive, and adjustment logs automatically here.
              </CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="hidden md:table-cell">Reason / Supplier</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((mv) => (
                    <TableRow key={mv.id}>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatDateTime(mv.created_at)}
                      </TableCell>
                      <TableCell className="font-medium text-xs">
                        {mv.medicines?.name ?? "—"} ({mv.medicines?.form})
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            mv.movement_type === "purchase_in" || mv.movement_type === "void_restore"
                              ? "default"
                              : mv.movement_type === "expired_writeoff"
                                ? "destructive"
                                : "outline"
                          }
                          className="capitalize"
                        >
                          {mv.movement_type.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-semibold tabular-nums text-xs",
                          mv.qty_change > 0 ? "text-brand-teal" : "text-brand-orange"
                        )}
                      >
                        {mv.qty_change > 0 ? `+${mv.qty_change}` : mv.qty_change}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs">
                        {mv.balance_after}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        {mv.suppliers?.name ? `${mv.suppliers.name} · ` : ""}
                        {mv.reason}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* GRN Receive Stock Dialog */}
      <Dialog open={Boolean(grnMed)} onOpenChange={(o) => !o && setGrnMed(null)}>
        <DialogContent onClose={() => setGrnMed(null)}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowDownLeft className="h-4 w-4 text-brand-teal" />
              Receive Stock (GRN) — {grnMed?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleGrnSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Supplier</Label>
              <Select value={grnSupplier} onChange={(e) => setGrnSupplier(e.target.value)}>
                <option value="">Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Quantity Received *</Label>
                <Input type="number" min={1} value={grnQty} onChange={(e) => setGrnQty(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Purchase Cost / Unit (₹)</Label>
                <Input type="number" step="0.01" min={0} value={grnCost} onChange={(e) => setGrnCost(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Batch No</Label>
                <Input value={grnBatch} onChange={(e) => setGrnBatch(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date</Label>
                <Input type="date" value={grnExpiry} onChange={(e) => setGrnExpiry(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGrnMed(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Receive Stock
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock Dialog */}
      <Dialog open={Boolean(adjMed)} onOpenChange={(o) => !o && setAdjMed(null)}>
        <DialogContent onClose={() => setAdjMed(null)}>
          <DialogHeader>
            <DialogTitle>Adjust Stock — {adjMed?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdjustSubmit} className="space-y-3.5">
            <p className="text-xs text-muted-foreground">
              Current stock: <strong className="tabular-nums text-foreground">{adjMed?.stock_qty}</strong>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={adjType} onChange={(e) => setAdjType(e.target.value as typeof adjType)}>
                  <option value="adjustment">Manual Adjustment (+/-)</option>
                  <option value="expired_writeoff">Expired Write-off (-)</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Qty Change *</Label>
                <Input
                  type="number"
                  value={adjChange}
                  onChange={(e) => setAdjChange(e.target.value)}
                  placeholder="e.g. -5 or +10"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Mandatory Reason *</Label>
              <Input
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="e.g. Physical audit count correction"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdjMed(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Apply Adjustment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add New Medicine / Tablet / Syrup Dialog */}
      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-lg" onClose={() => setNewOpen(false)}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-brand-orange" />
              Add New Medicine / Tablet / Syrup
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddMedicine} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Medicine Name *</Label>
                <Input
                  value={newMed.name}
                  onChange={(e) => setNewMed((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Dolo 650, Augmentin"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Generic / Composition</Label>
                <Input
                  value={newMed.generic_name}
                  onChange={(e) => setNewMed((p) => ({ ...p, generic_name: e.target.value }))}
                  placeholder="e.g. Paracetamol 650mg"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Form *</Label>
                <Select value={newMed.form} onChange={(e) => setNewMed((p) => ({ ...p, form: e.target.value }))}>
                  {MEDICINE_FORMS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Strength</Label>
                <Input
                  value={newMed.strength}
                  onChange={(e) => setNewMed((p) => ({ ...p, strength: e.target.value }))}
                  placeholder="650mg / 100ml"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Manufacturer</Label>
                <Input
                  value={newMed.manufacturer}
                  onChange={(e) => setNewMed((p) => ({ ...p, manufacturer: e.target.value }))}
                  placeholder="Micro Labs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label>MRP (₹) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={newMed.mrp}
                  onChange={(e) => setNewMed((p) => ({ ...p, mrp: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>GST %</Label>
                <Select value={newMed.gst_percent} onChange={(e) => setNewMed((p) => ({ ...p, gst_percent: e.target.value }))}>
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Opening Stock *</Label>
                <Input
                  type="number"
                  min={0}
                  value={newMed.stock_qty}
                  onChange={(e) => setNewMed((p) => ({ ...p, stock_qty: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Reorder Level</Label>
                <Input
                  type="number"
                  min={0}
                  value={newMed.reorder_level}
                  onChange={(e) => setNewMed((p) => ({ ...p, reorder_level: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Batch No</Label>
                <Input
                  value={newMed.batch_no}
                  onChange={(e) => setNewMed((p) => ({ ...p, batch_no: e.target.value }))}
                  placeholder="B-2026-01"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date</Label>
                <Input
                  type="date"
                  value={newMed.expiry_date}
                  onChange={(e) => setNewMed((p) => ({ ...p, expiry_date: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" variant="orange" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Medicine
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
