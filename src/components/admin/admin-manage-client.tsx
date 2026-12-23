"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CalendarClock,
  FlaskConical,
  Layers,
  Loader2,
  Pencil,
  Pill,
  Plus,
  Stethoscope,
  Truck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { parseCsvLine } from "@/lib/csv";
import { MEDICINE_FORMS } from "@/lib/constants";
import { formatINR, formatINRStrict } from "@/lib/utils";
import type {
  Department,
  Doctor,
  HospitalSettings,
  LabPackage,
  LabTest,
  Medicine,
  Supplier,
} from "@/types/hospital";

type PackageRow = LabPackage & {
  lab_package_items: { lab_test_id: string; lab_tests: { short_code: string } | null }[];
};

export function AdminManageClient({
  settings: initialSettings,
  departments,
  doctors,
  labTests,
  labPackages,
  medicines,
  suppliers,
}: {
  settings: HospitalSettings;
  departments: Department[];
  doctors: Doctor[];
  labTests: LabTest[];
  labPackages: PackageRow[];
  medicines: Medicine[];
  suppliers: Supplier[];
}) {
  const router = useRouter();
  const [medSearch, setMedSearch] = React.useState("");
  const [testSearch, setTestSearch] = React.useState("");

  // Settings
  const [settings, setSettings] = React.useState(initialSettings);
  const [savingSettings, setSavingSettings] = React.useState(false);

  // Modals
  const [deptModal, setDeptModal] = React.useState<Partial<Department> | null>(null);
  const [docModal, setDocModal] = React.useState<Partial<Doctor> | null>(null);
  const [testModal, setTestModal] = React.useState<Partial<LabTest> | null>(null);
  const [pkgModal, setPkgModal] = React.useState<{
    id?: string;
    code: string;
    name: string;
    description: string;
    bundle_price: number;
    test_ids: string[];
  } | null>(null);
  const [medModal, setMedModal] = React.useState<Partial<Medicine> | null>(null);
  const [supModal, setSupModal] = React.useState<Partial<Supplier> | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [importing, setImporting] = React.useState(false);

  const medCsvRef = React.useRef<HTMLInputElement>(null);
  const testCsvRef = React.useRef<HTMLInputElement>(null);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("hospital_settings")
        .update({
          hospital_name: settings.hospital_name.trim(),
          tagline: settings.tagline.trim(),
          address_line_1: settings.address_line_1.trim(),
          address_line_2: settings.address_line_2.trim(),
          address_line_3: settings.address_line_3.trim(),
          phone: settings.phone.trim(),
          email: settings.email.trim(),
          gstin: settings.gstin.trim(),
          drug_license_no: settings.drug_license_no.trim(),
          default_bill_format: settings.default_bill_format,
          bill_footer: settings.bill_footer.trim(),
        })
        .eq("id", 1);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Hospital settings saved");
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptModal?.name?.trim() || !deptModal?.code?.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        name: deptModal.name.trim(),
        code: deptModal.code.trim().toUpperCase(),
        description: (deptModal.description ?? "").trim(),
        is_active: deptModal.is_active ?? true,
      };
      const { error } = deptModal.id
        ? await supabase.from("departments").update(payload).eq("id", deptModal.id)
        : await supabase.from("departments").insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Department saved");
      setDeptModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docModal?.name?.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        name: docModal.name.trim(),
        department_id: docModal.department_id || null,
        qualifications: (docModal.qualifications ?? "").trim(),
        specialization: (docModal.specialization ?? "").trim(),
        registration_no: (docModal.registration_no ?? "").trim(),
        consultation_fee: Number(docModal.consultation_fee ?? 0),
        max_daily_tokens: Number(docModal.max_daily_tokens ?? 60),
        is_active: docModal.is_active ?? true,
        sort_order: Number(docModal.sort_order ?? 0),
      };
      const { error } = docModal.id
        ? await supabase.from("doctors").update(payload).eq("id", docModal.id)
        : await supabase.from("doctors").insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(docModal.id ? "Doctor updated" : "Doctor added");
      setDocModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testModal?.short_code?.trim() || !testModal?.full_name?.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        short_code: testModal.short_code.trim().toUpperCase(),
        full_name: testModal.full_name.trim(),
        category: (testModal.category ?? "General").trim(),
        sample_type: (testModal.sample_type ?? "Blood").trim(),
        price: Number(testModal.price ?? 0),
        is_active: testModal.is_active ?? true,
      };
      const { error } = testModal.id
        ? await supabase.from("lab_tests").update(payload).eq("id", testModal.id)
        : await supabase.from("lab_tests").insert(payload);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Lab test saved");
      setTestModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSavePkg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgModal?.code.trim() || !pkgModal.name.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      let pkgId = pkgModal.id;
      if (pkgId) {
        const { error } = await supabase
          .from("lab_packages")
          .update({
            code: pkgModal.code.trim().toUpperCase(),
            name: pkgModal.name.trim(),
            description: pkgModal.description.trim(),
            bundle_price: Number(pkgModal.bundle_price) || 0,
          })
          .eq("id", pkgId);
        if (error) { toast.error(error.message); return; }
        await supabase.from("lab_package_items").delete().eq("package_id", pkgId);
      } else {
        const { data, error } = await supabase
          .from("lab_packages")
          .insert({
            code: pkgModal.code.trim().toUpperCase(),
            name: pkgModal.name.trim(),
            description: pkgModal.description.trim(),
            bundle_price: Number(pkgModal.bundle_price) || 0,
          })
          .select("id")
          .single();
        if (error || !data) { toast.error(error?.message ?? "Could not create package"); return; }
        pkgId = data.id;
      }
      if (pkgModal.test_ids.length > 0) {
        await supabase.from("lab_package_items").insert(
          pkgModal.test_ids.map((tid) => ({ package_id: pkgId!, lab_test_id: tid }))
        );
      }
      toast.success("Lab package saved");
      setPkgModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medModal?.name?.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        name: medModal.name.trim(),
        generic_name: (medModal.generic_name ?? "").trim(),
        form: medModal.form ?? "TAB",
        strength: (medModal.strength ?? "").trim(),
        manufacturer: (medModal.manufacturer ?? "").trim(),
        mrp: Number(medModal.mrp ?? 0),
        gst_percent: Number(medModal.gst_percent ?? 12),
        stock_qty: Number(medModal.stock_qty ?? 0),
        reorder_level: Number(medModal.reorder_level ?? 10),
        batch_no: (medModal.batch_no ?? "").trim(),
        expiry_date: medModal.expiry_date || null,
        is_active: medModal.is_active ?? true,
      };
      const { error } = medModal.id
        ? await supabase.from("medicines").update(payload).eq("id", medModal.id)
        : await supabase.from("medicines").insert(payload);
      if (error) { toast.error(error.message); return; }
      toast.success("Medicine saved");
      setMedModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supModal?.name?.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        name: supModal.name.trim(),
        contact_person: (supModal.contact_person ?? "").trim(),
        phone: (supModal.phone ?? "").trim(),
        email: (supModal.email ?? "").trim(),
        gstin: (supModal.gstin ?? "").trim(),
        address: (supModal.address ?? "").trim(),
        is_active: supModal.is_active ?? true,
      };
      const { error } = supModal.id
        ? await supabase.from("suppliers").update(payload).eq("id", supModal.id)
        : await supabase.from("suppliers").insert(payload);
      if (error) { toast.error(error.message); return; }
      toast.success("Supplier saved");
      setSupModal(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  // CSV Bulk Import: Lab Tests (short_code,full_name,category,sample_type,price)
  const handleImportTests = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const start = lines[0]?.toLowerCase().includes("short_code") ? 1 : 0;
      const rows = lines.slice(start).map((line) => {
        const [short_code, full_name, category, sample_type, price] = parseCsvLine(line);
        return {
          short_code: (short_code ?? "").toUpperCase(),
          full_name: full_name ?? "",
          category: category || "General",
          sample_type: sample_type || "Blood",
          price: Number(price) || 0,
          is_active: true,
        };
      }).filter((r) => r.short_code && r.full_name);

      if (rows.length === 0) {
        toast.error("No valid rows found in CSV (columns: short_code,full_name,category,sample_type,price)");
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.from("lab_tests").upsert(rows, { onConflict: "short_code" });
      if (error) { toast.error(error.message); return; }
      toast.success(`Imported ${rows.length} lab tests`);
      router.refresh();
    } finally {
      setImporting(false);
    }
  };

  // CSV Bulk Import: Medicines (name,generic_name,form,strength,mrp,gst_percent,stock_qty,batch_no,expiry_date)
  const handleImportMeds = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const start = lines[0]?.toLowerCase().includes("name") ? 1 : 0;
      const rows = lines.slice(start).map((line) => {
        const [name, generic_name, form, strength, mrp, gst, stock, batch, exp] = parseCsvLine(line);
        return {
          name: name ?? "",
          generic_name: generic_name ?? "",
          form: (MEDICINE_FORMS.includes((form ?? "TAB").toUpperCase() as typeof MEDICINE_FORMS[number]) ? (form ?? "TAB").toUpperCase() : "TAB"),
          strength: strength ?? "",
          mrp: Number(mrp) || 0,
          gst_percent: Number(gst) || 12,
          stock_qty: Number(stock) || 0,
          batch_no: batch ?? "",
          expiry_date: exp || null,
          is_active: true,
        };
      }).filter((r) => r.name);

      if (rows.length === 0) {
        toast.error("No valid rows found (columns: name,generic_name,form,strength,mrp,gst_percent,stock_qty,batch_no,expiry_date)");
        return;
      }
      const supabase = createClient();
      const { error } = await supabase.from("medicines").insert(rows);
      if (error) { toast.error(error.message); return; }
      toast.success(`Imported ${rows.length} medicines`);
      router.refresh();
    } finally {
      setImporting(false);
    }
  };

  const filteredTests = labTests.filter(
    (t) =>
      !testSearch.trim() ||
      t.short_code.toLowerCase().includes(testSearch.trim().toLowerCase()) ||
      t.full_name.toLowerCase().includes(testSearch.trim().toLowerCase())
  );

  const filteredMeds = medicines.filter(
    (m) =>
      !medSearch.trim() ||
      m.name.toLowerCase().includes(medSearch.trim().toLowerCase()) ||
      m.generic_name.toLowerCase().includes(medSearch.trim().toLowerCase())
  );

  return (
    <Tabs defaultValue="doctors">
      <TabsList>
        <TabsTrigger value="doctors"><Stethoscope className="h-3.5 w-3.5" />Doctors ({doctors.length})</TabsTrigger>
        <TabsTrigger value="departments"><Layers className="h-3.5 w-3.5" />Depts ({departments.length})</TabsTrigger>
        <TabsTrigger value="tests"><FlaskConical className="h-3.5 w-3.5" />Lab Tests ({labTests.length})</TabsTrigger>
        <TabsTrigger value="packages"><FlaskConical className="h-3.5 w-3.5" />Panels ({labPackages.length})</TabsTrigger>
        <TabsTrigger value="medicines"><Pill className="h-3.5 w-3.5" />Medicines ({medicines.length})</TabsTrigger>
        <TabsTrigger value="suppliers"><Truck className="h-3.5 w-3.5" />Suppliers ({suppliers.length})</TabsTrigger>
        <TabsTrigger value="settings"><Building2 className="h-3.5 w-3.5" />Settings</TabsTrigger>
      </TabsList>

      {/* DOCTORS */}
      <TabsContent value="doctors">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Doctors, Fees &amp; Daily Token Caps</CardTitle>
            <Button size="sm" onClick={() => setDocModal({ name: "", consultation_fee: 500, max_daily_tokens: 60, is_active: true, sort_order: doctors.length + 1 })}>
              <Plus className="h-3.5 w-3.5" /> Add Doctor
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead className="hidden md:table-cell">Department</TableHead>
                <TableHead>Reg No</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Max Tokens</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <p className="font-medium text-sm">{d.name}</p>
                    <p className="text-[11px] text-muted-foreground">{d.qualifications || d.specialization}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {departments.find((dp) => dp.id === d.department_id)?.name ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{d.registration_no || "—"}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatINR(d.consultation_fee)}</TableCell>
                  <TableCell className="text-right hidden sm:table-cell text-xs tabular-nums">{d.max_daily_tokens}</TableCell>
                  <TableCell><Badge variant={d.is_active ? "default" : "outline"}>{d.is_active ? "Active" : "Off"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button asChild variant="outline" size="sm" title="Manage doctor timetable">
                        <Link href={`/admin/schedules?doctorId=${d.id}`}>
                          <CalendarClock className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Timetable</span>
                        </Link>
                      </Button>
                      <Button variant="outline" size="icon-sm" onClick={() => setDocModal(d)} title="Edit doctor">
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* DEPARTMENTS */}
      <TabsContent value="departments">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Hospital Departments</CardTitle>
            <Button size="sm" onClick={() => setDeptModal({ name: "", code: "", description: "", is_active: true })}>
              <Plus className="h-3.5 w-3.5" /> Add Department
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="hidden sm:table-cell">Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((dp) => (
                <TableRow key={dp.id}>
                  <TableCell><Badge variant="outline" className="font-mono">{dp.code}</Badge></TableCell>
                  <TableCell className="font-medium text-sm">{dp.name}</TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">{dp.description}</TableCell>
                  <TableCell><Badge variant={dp.is_active ? "default" : "outline"}>{dp.is_active ? "Active" : "Off"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="icon-sm" onClick={() => setDeptModal(dp)}><Pencil className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* LAB TESTS + CSV IMPORT */}
      <TabsContent value="tests">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Lab Test Catalog</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Input value={testSearch} onChange={(e) => setTestSearch(e.target.value)} placeholder="Filter..." className="h-8 w-40" />
              <input ref={testCsvRef} type="file" accept=".csv" className="hidden" onChange={(e) => handleImportTests(e.target.files?.[0])} />
              <Button size="sm" variant="outline" disabled={importing} onClick={() => testCsvRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Import CSV
              </Button>
              <Button size="sm" onClick={() => setTestModal({ short_code: "", full_name: "", category: "Biochemistry", sample_type: "Blood", price: 300, is_active: true })}>
                <Plus className="h-3.5 w-3.5" /> Add Test
              </Button>
            </div>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTests.map((t) => (
                <TableRow key={t.id}>
                  <TableCell><Badge variant="outline" className="font-mono font-semibold">{t.short_code}</Badge></TableCell>
                  <TableCell className="font-medium text-sm">{t.full_name}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{t.category} · {t.sample_type}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatINR(t.price)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="icon-sm" onClick={() => setTestModal(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* LAB PACKAGES */}
      <TabsContent value="packages">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Lab Panels &amp; Health Packages</CardTitle>
            <Button size="sm" onClick={() => setPkgModal({ code: "", name: "", description: "", bundle_price: 999, test_ids: [] })}>
              <Plus className="h-3.5 w-3.5" /> Add Panel
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Panel Name</TableHead>
                <TableHead>Included Tests</TableHead>
                <TableHead className="text-right">Ref Bundle Price</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {labPackages.map((p) => (
                <TableRow key={p.id}>
                  <TableCell><Badge variant="orange" className="font-mono font-semibold">{p.code}</Badge></TableCell>
                  <TableCell className="font-medium text-sm">{p.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {p.lab_package_items.map((it, i) => it.lab_tests ? (
                        <Badge key={i} variant="outline" className="font-mono text-[10px]">{it.lab_tests.short_code}</Badge>
                      ) : null)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatINR(p.bundle_price)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() =>
                        setPkgModal({
                          id: p.id,
                          code: p.code,
                          name: p.name,
                          description: p.description,
                          bundle_price: Number(p.bundle_price),
                          test_ids: p.lab_package_items.map((x) => x.lab_test_id),
                        })
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* MEDICINES + CSV IMPORT */}
      <TabsContent value="medicines">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Pharmacy Catalog</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Input value={medSearch} onChange={(e) => setMedSearch(e.target.value)} placeholder="Filter..." className="h-8 w-40" />
              <input ref={medCsvRef} type="file" accept=".csv" className="hidden" onChange={(e) => handleImportMeds(e.target.files?.[0])} />
              <Button size="sm" variant="outline" disabled={importing} onClick={() => medCsvRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" /> Import CSV
              </Button>
              <Button size="sm" onClick={() => setMedModal({ name: "", generic_name: "", form: "TAB", mrp: 10, gst_percent: 12, stock_qty: 100, reorder_level: 20, is_active: true })}>
                <Plus className="h-3.5 w-3.5" /> Add Medicine
              </Button>
            </div>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Form</TableHead>
                <TableHead className="hidden md:table-cell">Batch / Expiry</TableHead>
                <TableHead className="text-right">MRP</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMeds.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <p className="font-medium text-sm">{m.name} <span className="text-xs font-normal text-muted-foreground">{m.strength}</span></p>
                    <p className="text-[11px] text-muted-foreground">{m.generic_name}</p>
                  </TableCell>
                  <TableCell><Badge variant="outline" className="font-mono">{m.form}</Badge></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">{m.batch_no || "—"} {m.expiry_date ? `· ${m.expiry_date}` : ""}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatINRStrict(m.mrp)}</TableCell>
                  <TableCell className={`text-right tabular-nums font-semibold ${m.stock_qty <= m.reorder_level ? "text-brand-orange" : ""}`}>{m.stock_qty}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="icon-sm" onClick={() => setMedModal(m)}><Pencil className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* SUPPLIERS */}
      <TabsContent value="suppliers">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Pharmacy &amp; Lab Suppliers</CardTitle>
            <Button size="sm" onClick={() => setSupModal({ name: "", contact_person: "", phone: "", gstin: "", is_active: true })}>
              <Plus className="h-3.5 w-3.5" /> Add Supplier
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead className="hidden sm:table-cell">GSTIN</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-[11px] text-muted-foreground">{s.address}</p>
                  </TableCell>
                  <TableCell className="text-xs">{s.contact_person}<p className="text-muted-foreground tabular-nums">{s.phone}</p></TableCell>
                  <TableCell className="hidden sm:table-cell font-mono text-xs">{s.gstin || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="icon-sm" onClick={() => setSupModal(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* SETTINGS */}
      <TabsContent value="settings">
        <Card className="max-w-2xl">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Hospital Letterhead &amp; Print Defaults</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Hospital Name</Label><Input value={settings.hospital_name} onChange={(e) => setSettings({ ...settings, hospital_name: e.target.value })} required /></div>
                <div className="space-y-1.5"><Label>Tagline</Label><Input value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} /></div>
              </div>
              <div className="space-y-1.5"><Label>Address Line 1</Label><Input value={settings.address_line_1} onChange={(e) => setSettings({ ...settings, address_line_1: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Address Line 2</Label><Input value={settings.address_line_2} onChange={(e) => setSettings({ ...settings, address_line_2: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Address Line 3</Label><Input value={settings.address_line_3} onChange={(e) => setSettings({ ...settings, address_line_3: e.target.value })} /></div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5"><Label>Phone</Label><Input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>GSTIN</Label><Input value={settings.gstin} onChange={(e) => setSettings({ ...settings, gstin: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Drug License No</Label><Input value={settings.drug_license_no} onChange={(e) => setSettings({ ...settings, drug_license_no: e.target.value })} /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Default Bill Format</Label>
                  <Select value={settings.default_bill_format} onChange={(e) => setSettings({ ...settings, default_bill_format: e.target.value })}>
                    <option value="thermal">80mm Thermal Roll</option>
                    <option value="a5">A5 Invoice</option>
                    <option value="a4">A4 Invoice</option>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Bill Footer</Label><Input value={settings.bill_footer} onChange={(e) => setSettings({ ...settings, bill_footer: e.target.value })} /></div>
              </div>
              <Button type="submit" disabled={savingSettings}>{savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}Save Settings</Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Dialogs */}
      <Dialog open={Boolean(deptModal)} onOpenChange={(o) => !o && setDeptModal(null)}>
        <DialogContent onClose={() => setDeptModal(null)}>
          <DialogHeader><DialogTitle>{deptModal?.id ? "Edit Department" : "Add Department"}</DialogTitle></DialogHeader>
          {deptModal && (
            <form onSubmit={handleSaveDept} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Code *</Label><Input value={deptModal.code ?? ""} onChange={(e) => setDeptModal({ ...deptModal, code: e.target.value })} className="uppercase font-mono" required /></div>
                <div className="space-y-1.5 col-span-2"><Label>Name *</Label><Input value={deptModal.name ?? ""} onChange={(e) => setDeptModal({ ...deptModal, name: e.target.value })} required /></div>
              </div>
              <div className="space-y-1.5"><Label>Description</Label><Input value={deptModal.description ?? ""} onChange={(e) => setDeptModal({ ...deptModal, description: e.target.value })} /></div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDeptModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>Save</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(docModal)} onOpenChange={(o) => !o && setDocModal(null)}>
        <DialogContent onClose={() => setDocModal(null)}>
          <DialogHeader><DialogTitle>{docModal?.id ? "Edit Doctor" : "Add Doctor"}</DialogTitle></DialogHeader>
          {docModal && (
            <form onSubmit={handleSaveDoctor} className="space-y-3.5">
              <div className="space-y-1.5"><Label>Doctor Name *</Label><Input value={docModal.name ?? ""} onChange={(e) => setDocModal({ ...docModal, name: e.target.value })} required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select value={docModal.department_id ?? ""} onChange={(e) => setDocModal({ ...docModal, department_id: e.target.value || null })}>
                    <option value="">None</option>
                    {departments.map((dp) => <option key={dp.id} value={dp.id}>{dp.name}</option>)}
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>Reg No</Label><Input value={docModal.registration_no ?? ""} onChange={(e) => setDocModal({ ...docModal, registration_no: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Qualifications</Label><Input value={docModal.qualifications ?? ""} onChange={(e) => setDocModal({ ...docModal, qualifications: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Specialization</Label><Input value={docModal.specialization ?? ""} onChange={(e) => setDocModal({ ...docModal, specialization: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Consultation Fee (₹) *</Label><Input type="number" min={0} value={docModal.consultation_fee ?? 0} onChange={(e) => setDocModal({ ...docModal, consultation_fee: Number(e.target.value) })} required /></div>
                <div className="space-y-1.5"><Label>Max Daily Tokens</Label><Input type="number" min={1} value={docModal.max_daily_tokens ?? 60} onChange={(e) => setDocModal({ ...docModal, max_daily_tokens: Number(e.target.value) })} /></div>
              </div>
              <div className="flex items-center justify-between pt-1"><Label>Active</Label><Switch checked={docModal.is_active ?? true} onCheckedChange={(v) => setDocModal({ ...docModal, is_active: v })} /></div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDocModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>Save Doctor</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(testModal)} onOpenChange={(o) => !o && setTestModal(null)}>
        <DialogContent onClose={() => setTestModal(null)}>
          <DialogHeader><DialogTitle>{testModal?.id ? "Edit Lab Test" : "Add Lab Test"}</DialogTitle></DialogHeader>
          {testModal && (
            <form onSubmit={handleSaveTest} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Shortcut *</Label><Input value={testModal.short_code ?? ""} onChange={(e) => setTestModal({ ...testModal, short_code: e.target.value })} className="uppercase font-mono" required /></div>
                <div className="space-y-1.5 col-span-2"><Label>Full Name *</Label><Input value={testModal.full_name ?? ""} onChange={(e) => setTestModal({ ...testModal, full_name: e.target.value })} required /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Category</Label><Input value={testModal.category ?? ""} onChange={(e) => setTestModal({ ...testModal, category: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Sample</Label><Input value={testModal.sample_type ?? ""} onChange={(e) => setTestModal({ ...testModal, sample_type: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Price (₹) *</Label><Input type="number" min={0} value={testModal.price ?? 0} onChange={(e) => setTestModal({ ...testModal, price: Number(e.target.value) })} required /></div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTestModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>Save Test</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(pkgModal)} onOpenChange={(o) => !o && setPkgModal(null)}>
        <DialogContent className="max-w-xl" onClose={() => setPkgModal(null)}>
          <DialogHeader><DialogTitle>{pkgModal?.id ? "Edit Lab Panel" : "New Lab Panel"}</DialogTitle></DialogHeader>
          {pkgModal && (
            <form onSubmit={handleSavePkg} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Code *</Label><Input value={pkgModal.code} onChange={(e) => setPkgModal({ ...pkgModal, code: e.target.value })} className="uppercase font-mono" required /></div>
                <div className="space-y-1.5 col-span-2"><Label>Name *</Label><Input value={pkgModal.name} onChange={(e) => setPkgModal({ ...pkgModal, name: e.target.value })} required /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5 col-span-2"><Label>Description</Label><Input value={pkgModal.description} onChange={(e) => setPkgModal({ ...pkgModal, description: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Ref Price (₹)</Label><Input type="number" min={0} value={pkgModal.bundle_price} onChange={(e) => setPkgModal({ ...pkgModal, bundle_price: Number(e.target.value) })} /></div>
              </div>
              <div className="space-y-1.5">
                <Label>Included Tests ({pkgModal.test_ids.length} selected)</Label>
                <div className="max-h-48 overflow-y-auto rounded-md border border-border p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {labTests.map((t) => {
                    const checked = pkgModal.test_ids.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setPkgModal({
                            ...pkgModal,
                            test_ids: checked
                              ? pkgModal.test_ids.filter((x) => x !== t.id)
                              : [...pkgModal.test_ids, t.id],
                          })
                        }
                        className={`rounded border px-2 py-1 text-left text-[11px] font-mono cursor-pointer ${
                          checked ? "border-brand-teal bg-brand-teal-soft text-brand-teal font-semibold" : "border-border bg-card text-muted-foreground"
                        }`}
                      >
                        {t.short_code}
                      </button>
                    );
                  })}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPkgModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>Save Panel</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(medModal)} onOpenChange={(o) => !o && setMedModal(null)}>
        <DialogContent onClose={() => setMedModal(null)}>
          <DialogHeader><DialogTitle>{medModal?.id ? "Edit Medicine" : "Add Medicine"}</DialogTitle></DialogHeader>
          {medModal && (
            <form onSubmit={handleSaveMed} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5 col-span-2"><Label>Name *</Label><Input value={medModal.name ?? ""} onChange={(e) => setMedModal({ ...medModal, name: e.target.value })} required /></div>
                <div className="space-y-1.5">
                  <Label>Form</Label>
                  <Select value={medModal.form ?? "TAB"} onChange={(e) => setMedModal({ ...medModal, form: e.target.value })}>
                    {MEDICINE_FORMS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Generic</Label><Input value={medModal.generic_name ?? ""} onChange={(e) => setMedModal({ ...medModal, generic_name: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Strength</Label><Input value={medModal.strength ?? ""} onChange={(e) => setMedModal({ ...medModal, strength: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>MRP (₹) *</Label><Input type="number" step="0.01" min={0} value={medModal.mrp ?? 0} onChange={(e) => setMedModal({ ...medModal, mrp: Number(e.target.value) })} required /></div>
                <div className="space-y-1.5"><Label>GST %</Label><Input type="number" step="0.5" min={0} max={28} value={medModal.gst_percent ?? 12} onChange={(e) => setMedModal({ ...medModal, gst_percent: Number(e.target.value) })} /></div>
                <div className="space-y-1.5"><Label>Stock *</Label><Input type="number" min={0} value={medModal.stock_qty ?? 0} onChange={(e) => setMedModal({ ...medModal, stock_qty: Number(e.target.value) })} required /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Reorder At</Label><Input type="number" min={0} value={medModal.reorder_level ?? 10} onChange={(e) => setMedModal({ ...medModal, reorder_level: Number(e.target.value) })} /></div>
                <div className="space-y-1.5"><Label>Batch</Label><Input value={medModal.batch_no ?? ""} onChange={(e) => setMedModal({ ...medModal, batch_no: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Expiry</Label><Input type="date" value={medModal.expiry_date ?? ""} onChange={(e) => setMedModal({ ...medModal, expiry_date: e.target.value })} /></div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMedModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>Save Medicine</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(supModal)} onOpenChange={(o) => !o && setSupModal(null)}>
        <DialogContent onClose={() => setSupModal(null)}>
          <DialogHeader><DialogTitle>{supModal?.id ? "Edit Supplier" : "Add Supplier"}</DialogTitle></DialogHeader>
          {supModal && (
            <form onSubmit={handleSaveSupplier} className="space-y-3.5">
              <div className="space-y-1.5"><Label>Supplier Name *</Label><Input value={supModal.name ?? ""} onChange={(e) => setSupModal({ ...supModal, name: e.target.value })} required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Contact Person</Label><Input value={supModal.contact_person ?? ""} onChange={(e) => setSupModal({ ...supModal, contact_person: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Phone</Label><Input value={supModal.phone ?? ""} onChange={(e) => setSupModal({ ...supModal, phone: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>GSTIN</Label><Input value={supModal.gstin ?? ""} onChange={(e) => setSupModal({ ...supModal, gstin: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={supModal.email ?? ""} onChange={(e) => setSupModal({ ...supModal, email: e.target.value })} /></div>
              </div>
              <div className="space-y-1.5"><Label>Address</Label><Input value={supModal.address ?? ""} onChange={(e) => setSupModal({ ...supModal, address: e.target.value })} /></div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setSupModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>Save Supplier</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
