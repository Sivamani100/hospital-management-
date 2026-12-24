"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { downloadCsv, parseCsvLine } from "@/lib/csv";
import { getISTDateStr } from "@/lib/utils";
import { MEDICINE_FORMS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ParsedRow<T> {
  line: number;
  data: T;
  error?: string;
}

interface LabImportRow {
  short_code: string;
  full_name: string;
  category: string;
  sample_type: string;
  price: number;
}

interface MedImportRow {
  name: string;
  generic_name: string;
  form: string;
  strength: string;
  mrp: number;
  gst_percent: number;
  stock_qty: number;
  batch_no: string;
  expiry_date: string | null;
}

export function AdminImportsClient({
  exportCounts,
}: {
  exportCounts: {
    patients: number;
    bills: number;
    labTests: number;
    medicines: number;
    doctors: number;
  };
}) {
  const router = useRouter();
  const [labPreview, setLabPreview] = React.useState<ParsedRow<LabImportRow>[] | null>(null);
  const [medPreview, setMedPreview] = React.useState<ParsedRow<MedImportRow>[] | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [exporting, setExporting] = React.useState<string | null>(null);

  const labFileRef = React.useRef<HTMLInputElement>(null);
  const medFileRef = React.useRef<HTMLInputElement>(null);

  const handleLabFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const start = lines[0]?.toLowerCase().includes("short_code") ? 1 : 0;
    const parsed: ParsedRow<LabImportRow>[] = lines.slice(start).map((line, idx) => {
      const [code, full, cat, sample, priceStr] = parseCsvLine(line);
      const short_code = (code ?? "").trim().toUpperCase();
      const full_name = (full ?? "").trim();
      const price = Number(priceStr);
      let error: string | undefined;
      if (!short_code) error = "Missing short_code";
      else if (!full_name) error = "Missing full_name";
      else if (!Number.isFinite(price) || price < 0) error = `Invalid price "${priceStr}"`;
      return {
        line: start + idx + 1,
        data: {
          short_code,
          full_name,
          category: (cat ?? "").trim() || "General",
          sample_type: (sample ?? "").trim() || "Blood",
          price: Number.isFinite(price) && price >= 0 ? price : 0,
        },
        error,
      };
    });
    setLabPreview(parsed);
  };

  const handleMedFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const start = lines[0]?.toLowerCase().includes("name") ? 1 : 0;
    const parsed: ParsedRow<MedImportRow>[] = lines.slice(start).map((line, idx) => {
      const [name, generic, form, strength, mrpStr, gstStr, stockStr, batch, exp] = parseCsvLine(line);
      const cleanName = (name ?? "").trim();
      const rawForm = ((form ?? "TAB").trim().toUpperCase() || "TAB");
      const mrp = Number(mrpStr);
      const gst = gstStr ? Number(gstStr) : 12;
      const stock = stockStr ? Number(stockStr) : 0;
      let error: string | undefined;
      if (!cleanName) error = "Missing name";
      else if (!MEDICINE_FORMS.includes(rawForm as (typeof MEDICINE_FORMS)[number]))
        error = `Invalid form "${rawForm}" (use ${MEDICINE_FORMS.join("/")})`;
      else if (!Number.isFinite(mrp) || mrp < 0) error = `Invalid MRP "${mrpStr}"`;
      else if (!Number.isFinite(stock) || stock < 0) error = `Invalid stock "${stockStr}"`;
      else if (exp && !/^\d{4}-\d{2}-\d{2}$/.test(exp.trim())) error = `Expiry must be YYYY-MM-DD`;

      return {
        line: start + idx + 1,
        data: {
          name: cleanName,
          generic_name: (generic ?? "").trim(),
          form: rawForm,
          strength: (strength ?? "").trim(),
          mrp: Number.isFinite(mrp) && mrp >= 0 ? mrp : 0,
          gst_percent: Number.isFinite(gst) ? gst : 12,
          stock_qty: Number.isFinite(stock) ? Math.floor(stock) : 0,
          batch_no: (batch ?? "").trim(),
          expiry_date: exp?.trim() || null,
        },
        error,
      };
    });
    setMedPreview(parsed);
  };

  const commitLabImport = async () => {
    if (!labPreview) return;
    const valid = labPreview.filter((r) => !r.error).map((r) => ({ ...r.data, is_active: true }));
    if (valid.length === 0) {
      toast.error("No valid rows to import");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("lab_tests").upsert(valid, { onConflict: "short_code" });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Imported ${valid.length} lab tests successfully`);
      setLabPreview(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const commitMedImport = async () => {
    if (!medPreview) return;
    const valid = medPreview.filter((r) => !r.error).map((r) => ({ ...r.data, is_active: true }));
    if (valid.length === 0) {
      toast.error("No valid rows to import");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("medicines").insert(valid);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Imported ${valid.length} medicines successfully`);
      setMedPreview(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const downloadLabErrors = () => {
    if (!labPreview) return;
    const errs = labPreview.filter((r) => r.error);
    downloadCsv(
      "lab-import-errors.csv",
      ["Line", "short_code", "full_name", "Error"],
      errs.map((r) => [r.line, r.data.short_code, r.data.full_name, r.error])
    );
  };

  const downloadMedErrors = () => {
    if (!medPreview) return;
    const errs = medPreview.filter((r) => r.error);
    downloadCsv(
      "medicine-import-errors.csv",
      ["Line", "name", "form", "Error"],
      errs.map((r) => [r.line, r.data.name, r.data.form, r.error])
    );
  };

  const exportTable = async (kind: "patients" | "bills" | "lab_tests" | "medicines" | "doctors") => {
    setExporting(kind);
    try {
      const supabase = createClient();
      const today = getISTDateStr();
      if (kind === "patients") {
        const { data, error } = await supabase
          .from("patients")
          .select("ref_no, name, gender, age, phone, address, created_at")
          .order("created_at", { ascending: false })
          .limit(5000);
        if (error) throw error;
        downloadCsv(
          `swetha-patients-${today}.csv`,
          ["ref_no", "name", "gender", "age", "phone", "address", "created_at"],
          (data ?? []).map((r) => [r.ref_no, r.name, r.gender, r.age, r.phone, r.address, r.created_at])
        );
      } else if (kind === "bills") {
        const { data, error } = await supabase
          .from("bills")
          .select("bill_number, bill_type, subtotal, discount, tax_total, grand_total, refunded_amount, payment_method, payment_status, created_at, patients(ref_no, name)")
          .order("created_at", { ascending: false })
          .limit(5000);
        if (error) throw error;
        const rows = (data ?? []) as unknown as {
          bill_number: string;
          bill_type: string;
          subtotal: number;
          discount: number;
          tax_total: number;
          grand_total: number;
          refunded_amount: number;
          payment_method: string;
          payment_status: string;
          created_at: string;
          patients: { ref_no: string; name: string } | null;
        }[];
        downloadCsv(
          `swetha-bills-${today}.csv`,
          ["bill_number", "bill_type", "ref_no", "patient_name", "subtotal", "discount", "tax_total", "grand_total", "refunded_amount", "payment_method", "payment_status", "created_at"],
          rows.map((r) => [r.bill_number, r.bill_type, r.patients?.ref_no, r.patients?.name, r.subtotal, r.discount, r.tax_total, r.grand_total, r.refunded_amount, r.payment_method, r.payment_status, r.created_at])
        );
      } else if (kind === "lab_tests") {
        const { data, error } = await supabase
          .from("lab_tests")
          .select("short_code, full_name, category, sample_type, price, is_active")
          .order("short_code", { ascending: true });
        if (error) throw error;
        downloadCsv(
          `swetha-lab-tests-${today}.csv`,
          ["short_code", "full_name", "category", "sample_type", "price", "is_active"],
          (data ?? []).map((r) => [r.short_code, r.full_name, r.category, r.sample_type, r.price, r.is_active])
        );
      } else if (kind === "medicines") {
        const { data, error } = await supabase
          .from("medicines")
          .select("name, generic_name, form, strength, mrp, gst_percent, stock_qty, reorder_level, batch_no, expiry_date, is_active")
          .order("name", { ascending: true });
        if (error) throw error;
        downloadCsv(
          `swetha-medicines-${today}.csv`,
          ["name", "generic_name", "form", "strength", "mrp", "gst_percent", "stock_qty", "reorder_level", "batch_no", "expiry_date", "is_active"],
          (data ?? []).map((r) => [r.name, r.generic_name, r.form, r.strength, r.mrp, r.gst_percent, r.stock_qty, r.reorder_level, r.batch_no, r.expiry_date, r.is_active])
        );
      } else if (kind === "doctors") {
        const { data, error } = await supabase
          .from("doctors")
          .select("name, qualifications, specialization, registration_no, consultation_fee, max_daily_tokens, is_active")
          .order("name", { ascending: true });
        if (error) throw error;
        downloadCsv(
          `swetha-doctors-${today}.csv`,
          ["name", "qualifications", "specialization", "registration_no", "consultation_fee", "max_daily_tokens", "is_active"],
          (data ?? []).map((r) => [r.name, r.qualifications, r.specialization, r.registration_no, r.consultation_fee, r.max_daily_tokens, r.is_active])
        );
      }
      toast.success(`Exported ${kind.replace("_", " ")} CSV (opens cleanly in Excel)`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(null);
    }
  };

  const labValid = labPreview?.filter((r) => !r.error).length ?? 0;
  const labErrors = labPreview?.filter((r) => r.error).length ?? 0;
  const medValid = medPreview?.filter((r) => !r.error).length ?? 0;
  const medErrors = medPreview?.filter((r) => r.error).length ?? 0;

  return (
    <Tabs defaultValue="export">
      <TabsList>
        <TabsTrigger value="export">
          <Download className="h-3.5 w-3.5" />
          Export Data (CSV / Excel)
        </TabsTrigger>
        <TabsTrigger value="lab-import">
          <Upload className="h-3.5 w-3.5" />
          Import Lab Tests
        </TabsTrigger>
        <TabsTrigger value="med-import">
          <Upload className="h-3.5 w-3.5" />
          Import Medicines
        </TabsTrigger>
      </TabsList>

      {/* EXPORTS */}
      <TabsContent value="export" className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { key: "patients" as const, title: "Patients Directory", count: exportCounts.patients, desc: "All registered patients with Ref No, demographics & phone." },
            { key: "bills" as const, title: "Bills & Revenue Ledger", count: exportCounts.bills, desc: "OP, Lab & Pharmacy invoices with tax, refund & payment mode." },
            { key: "lab_tests" as const, title: "Lab Test Catalog", count: exportCounts.labTests, desc: "Shortcut codes, full names, categories & prices." },
            { key: "medicines" as const, title: "Pharmacy Inventory", count: exportCounts.medicines, desc: "SKUs, MRP, GST%, stock qty, batch & expiry dates." },
            { key: "doctors" as const, title: "Doctors Master", count: exportCounts.doctors, desc: "Names, qualifications, Reg No & consultation fees." },
          ].map((item) => (
            <Card key={item.key}>
              <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <Badge variant="outline" className="tabular-nums">{item.count} rows</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={exporting !== null}
                  onClick={() => exportTable(item.key)}
                >
                  {exporting === item.key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileSpreadsheet className="h-3.5 w-3.5" />}
                  Download CSV (Excel-ready)
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          All exported CSVs include a UTF-8 BOM so Telugu names and ₹ symbols open cleanly inside Microsoft Excel &amp; Google Sheets. Use browser Print → Save as PDF on any report/bill view for PDF copies.
        </p>
      </TabsContent>

      {/* LAB TEST CSV PREVIEW IMPORT */}
      <TabsContent value="lab-import" className="space-y-4">
        <Card>
          <CardHeader className="pb-3 border-b border-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0">
            <div>
              <CardTitle>Lab Tests CSV Import Wizard</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Columns: <code className="font-mono text-foreground">short_code,full_name,category,sample_type,price</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadCsv(
                    "lab-tests-template.csv",
                    ["short_code", "full_name", "category", "sample_type", "price"],
                    [["CUE", "Complete Urine Examination", "Pathology", "Urine", 300]]
                  )
                }
              >
                Template CSV
              </Button>
              <input ref={labFileRef} type="file" accept=".csv" className="hidden" onChange={(e) => handleLabFile(e.target.files?.[0])} />
              <Button size="sm" onClick={() => labFileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Select CSV
              </Button>
            </div>
          </CardHeader>

          {labPreview && (
            <CardContent className="p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-5 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-brand-teal">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {labValid} valid
                  </span>
                  {labErrors > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-destructive">
                      <AlertCircle className="h-3.5 w-3.5" /> {labErrors} errors
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {labErrors > 0 && (
                    <Button size="sm" variant="outline" onClick={downloadLabErrors}>Download Error Report</Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setLabPreview(null)}>Clear</Button>
                  <Button size="sm" disabled={busy || labValid === 0} onClick={commitLabImport}>
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Import {labValid} Valid Rows
                  </Button>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Line</TableHead><TableHead>Code</TableHead><TableHead>Full Name</TableHead><TableHead>Price</TableHead><TableHead>Validation</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {labPreview.slice(0, 50).map((r) => (
                    <TableRow key={r.line} className={r.error ? "bg-[#fdf0eb]" : ""}>
                      <TableCell className="text-xs tabular-nums">{r.line}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold">{r.data.short_code}</TableCell>
                      <TableCell className="text-xs">{r.data.full_name}</TableCell>
                      <TableCell className="text-xs tabular-nums">₹{r.data.price}</TableCell>
                      <TableCell>
                        {r.error ? <Badge variant="destructive">{r.error}</Badge> : <Badge variant="default">OK</Badge>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      </TabsContent>

      {/* MEDICINE CSV PREVIEW IMPORT */}
      <TabsContent value="med-import" className="space-y-4">
        <Card>
          <CardHeader className="pb-3 border-b border-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0">
            <div>
              <CardTitle>Medicines CSV Import Wizard</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Columns: <code className="font-mono text-foreground">name,generic_name,form,strength,mrp,gst_percent,stock_qty,batch_no,expiry_date</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadCsv(
                    "medicines-template.csv",
                    ["name", "generic_name", "form", "strength", "mrp", "gst_percent", "stock_qty", "batch_no", "expiry_date"],
                    [["Dolo 650", "Paracetamol", "TAB", "650 mg", 3.4, 12, 500, "DL26A1", "2028-06-30"]]
                  )
                }
              >
                Template CSV
              </Button>
              <input ref={medFileRef} type="file" accept=".csv" className="hidden" onChange={(e) => handleMedFile(e.target.files?.[0])} />
              <Button size="sm" onClick={() => medFileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Select CSV
              </Button>
            </div>
          </CardHeader>

          {medPreview && (
            <CardContent className="p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-5 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-brand-teal">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {medValid} valid
                  </span>
                  {medErrors > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-destructive">
                      <AlertCircle className="h-3.5 w-3.5" /> {medErrors} errors
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {medErrors > 0 && (
                    <Button size="sm" variant="outline" onClick={downloadMedErrors}>Download Error Report</Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setMedPreview(null)}>Clear</Button>
                  <Button size="sm" disabled={busy || medValid === 0} onClick={commitMedImport}>
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Import {medValid} Valid Rows
                  </Button>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Line</TableHead><TableHead>Medicine</TableHead><TableHead>Form</TableHead><TableHead>MRP</TableHead><TableHead>Stock</TableHead><TableHead>Validation</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {medPreview.slice(0, 50).map((r) => (
                    <TableRow key={r.line} className={r.error ? "bg-[#fdf0eb]" : ""}>
                      <TableCell className="text-xs tabular-nums">{r.line}</TableCell>
                      <TableCell className="text-xs font-medium">{r.data.name}</TableCell>
                      <TableCell className="font-mono text-xs">{r.data.form}</TableCell>
                      <TableCell className="text-xs tabular-nums">₹{r.data.mrp}</TableCell>
                      <TableCell className="text-xs tabular-nums">{r.data.stock_qty}</TableCell>
                      <TableCell>
                        {r.error ? <Badge variant="destructive">{r.error}</Badge> : <Badge variant="default">OK</Badge>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      </TabsContent>
    </Tabs>
  );
}
