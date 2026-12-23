"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  Building2,
  FlaskConical,
  Loader2,
  Pencil,
  Pill,
  Plus,
  Stethoscope,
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
import { RefNoPill } from "@/components/status-badge";
import { formatDateTime, formatINR, formatINRStrict } from "@/lib/utils";
import type {
  Doctor,
  HospitalSettings,
  IpAdmission,
  LabTest,
  Medicine,
} from "@/types/hospital";

type IpRow = IpAdmission & {
  patients: { ref_no: string; name: string } | null;
  doctors: { name: string } | null;
};

export function AdminManageClient({
  settings: initialSettings,
  doctors,
  labTests,
  medicines,
  ipAdmissions,
}: {
  settings: HospitalSettings;
  doctors: Doctor[];
  labTests: LabTest[];
  medicines: Medicine[];
  ipAdmissions: IpRow[];
}) {
  const router = useRouter();
  const [medSearch, setMedSearch] = React.useState("");
  const [testSearch, setTestSearch] = React.useState("");

  // Settings form
  const [settings, setSettings] = React.useState(initialSettings);
  const [savingSettings, setSavingSettings] = React.useState(false);

  // Doctor modal
  const [docModal, setDocModal] = React.useState<Partial<Doctor> | null>(null);
  const [savingDoc, setSavingDoc] = React.useState(false);

  // Lab Test modal
  const [testModal, setTestModal] = React.useState<Partial<LabTest> | null>(null);
  const [savingTest, setSavingTest] = React.useState(false);

  // Medicine modal
  const [medModal, setMedModal] = React.useState<Partial<Medicine> | null>(null);
  const [savingMed, setSavingMed] = React.useState(false);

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

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docModal?.name?.trim()) return;
    setSavingDoc(true);
    try {
      const supabase = createClient();
      const payload = {
        name: docModal.name.trim(),
        qualifications: (docModal.qualifications ?? "").trim(),
        specialization: (docModal.specialization ?? "").trim(),
        registration_no: (docModal.registration_no ?? "").trim(),
        consultation_fee: Number(docModal.consultation_fee ?? 0),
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
      setSavingDoc(false);
    }
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testModal?.short_code?.trim() || !testModal?.full_name?.trim()) return;
    setSavingTest(true);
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
      toast.success(testModal.id ? "Lab test updated" : "Lab test added");
      setTestModal(null);
      router.refresh();
    } finally {
      setSavingTest(false);
    }
  };

  const handleSaveMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medModal?.name?.trim()) return;
    setSavingMed(true);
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
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(medModal.id ? "Medicine updated" : "Medicine added");
      setMedModal(null);
      router.refresh();
    } finally {
      setSavingMed(false);
    }
  };

  const handleDischarge = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("ip_admissions")
      .update({ status: "discharged", discharged_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Patient marked discharged");
    router.refresh();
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
        <TabsTrigger value="doctors">
          <Stethoscope className="h-3.5 w-3.5" />
          Doctors ({doctors.length})
        </TabsTrigger>
        <TabsTrigger value="tests">
          <FlaskConical className="h-3.5 w-3.5" />
          Lab Tests ({labTests.length})
        </TabsTrigger>
        <TabsTrigger value="medicines">
          <Pill className="h-3.5 w-3.5" />
          Medicines ({medicines.length})
        </TabsTrigger>
        <TabsTrigger value="ip">
          <BedDouble className="h-3.5 w-3.5" />
          IP Admissions ({ipAdmissions.length})
        </TabsTrigger>
        <TabsTrigger value="settings">
          <Building2 className="h-3.5 w-3.5" />
          Hospital Settings
        </TabsTrigger>
      </TabsList>

      {/* DOCTORS */}
      <TabsContent value="doctors">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Doctors &amp; Consultation Fees</CardTitle>
            <Button
              size="sm"
              onClick={() =>
                setDocModal({
                  name: "",
                  qualifications: "",
                  specialization: "",
                  registration_no: "",
                  consultation_fee: 500,
                  is_active: true,
                  sort_order: doctors.length + 1,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Doctor
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>Qualifications</TableHead>
                <TableHead>Reg. No</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {d.qualifications || d.specialization}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{d.registration_no || "—"}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatINR(d.consultation_fee)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={d.is_active ? "default" : "outline"}>
                      {d.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => setDocModal(d)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* LAB TESTS */}
      <TabsContent value="tests">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Lab Test Catalog &amp; Shortcut Codes</CardTitle>
            <div className="flex items-center gap-2">
              <Input
                value={testSearch}
                onChange={(e) => setTestSearch(e.target.value)}
                placeholder="Filter code or name..."
                className="h-8 w-48"
              />
              <Button
                size="sm"
                onClick={() =>
                  setTestModal({
                    short_code: "",
                    full_name: "",
                    category: "Biochemistry",
                    sample_type: "Blood",
                    price: 300,
                    is_active: true,
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Test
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
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTests.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <Badge variant="outline" className="font-mono font-semibold">
                      {t.short_code}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">{t.full_name}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                    {t.category} · {t.sample_type}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatINR(t.price)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={t.is_active ? "default" : "outline"}>
                      {t.is_active ? "Active" : "Off"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => setTestModal(t)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* MEDICINES */}
      <TabsContent value="medicines">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0 pb-3 border-b border-border">
            <CardTitle>Pharmacy Inventory</CardTitle>
            <div className="flex items-center gap-2">
              <Input
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Filter medicine..."
                className="h-8 w-48"
              />
              <Button
                size="sm"
                onClick={() =>
                  setMedModal({
                    name: "",
                    generic_name: "",
                    form: "TAB",
                    strength: "",
                    manufacturer: "",
                    mrp: 10,
                    gst_percent: 12,
                    stock_qty: 100,
                    reorder_level: 20,
                    batch_no: "",
                    is_active: true,
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Medicine
              </Button>
            </div>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead>Form</TableHead>
                <TableHead className="hidden md:table-cell">Batch / Exp</TableHead>
                <TableHead className="text-right">MRP</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMeds.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">
                      {m.name} <span className="text-xs font-normal text-muted-foreground">{m.strength}</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">{m.generic_name}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">{m.form}</Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                    {m.batch_no || "—"} {m.expiry_date ? `· ${m.expiry_date}` : ""}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatINRStrict(m.mrp)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span
                      className={
                        m.stock_qty <= m.reorder_level
                          ? "font-semibold text-brand-orange"
                          : "font-medium text-foreground"
                      }
                    >
                      {m.stock_qty}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => setMedModal(m)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* IP ADMISSIONS */}
      <TabsContent value="ip">
        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Inpatient (IP) Admissions</CardTitle>
          </CardHeader>
          {ipAdmissions.length === 0 ? (
            <CardContent className="p-8 text-center text-xs text-muted-foreground">
              No inpatient admissions yet. OP Reception can add IP records from any patient&apos;s profile.
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Ward / Bed</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Admitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ipAdmissions.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      {a.patients && (
                        <div className="flex items-center gap-2">
                          <RefNoPill refNo={a.patients.ref_no} />
                          <span className="font-medium">{a.patients.name}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {a.ward_room} {a.bed_no ? `· Bed ${a.bed_no}` : ""}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {a.doctors?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDateTime(a.admitted_at)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={a.status === "admitted" ? "orange" : "outline"}>
                        {a.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {a.status === "admitted" && (
                        <Button size="sm" variant="outline" onClick={() => handleDischarge(a.id)}>
                          Discharge
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </TabsContent>

      {/* HOSPITAL SETTINGS */}
      <TabsContent value="settings">
        <Card className="max-w-2xl">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Hospital Letterhead &amp; Print Settings</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Hospital Name</Label>
                  <Input
                    value={settings.hospital_name}
                    onChange={(e) => setSettings({ ...settings, hospital_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tagline</Label>
                  <Input
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Letterhead Line 1 (Address)</Label>
                <Input
                  value={settings.address_line_1}
                  onChange={(e) => setSettings({ ...settings, address_line_1: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Letterhead Line 2 (City / PIN)</Label>
                <Input
                  value={settings.address_line_2}
                  onChange={(e) => setSettings({ ...settings, address_line_2: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Letterhead Line 3 (Contact / Hours)</Label>
                <Input
                  value={settings.address_line_3}
                  onChange={(e) => setSettings({ ...settings, address_line_3: e.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>GSTIN</Label>
                  <Input
                    value={settings.gstin}
                    onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Drug License No</Label>
                  <Input
                    value={settings.drug_license_no}
                    onChange={(e) => setSettings({ ...settings, drug_license_no: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Default Bill Format</Label>
                  <Select
                    value={settings.default_bill_format}
                    onChange={(e) => setSettings({ ...settings, default_bill_format: e.target.value })}
                  >
                    <option value="thermal">80mm Thermal Roll</option>
                    <option value="a5">A5 Invoice</option>
                    <option value="a4">A4 Invoice</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Bill Footer Message</Label>
                  <Input
                    value={settings.bill_footer}
                    onChange={(e) => setSettings({ ...settings, bill_footer: e.target.value })}
                  />
                </div>
              </div>
              <Button type="submit" disabled={savingSettings}>
                {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Settings
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Doctor Dialog */}
      <Dialog open={Boolean(docModal)} onOpenChange={(o) => !o && setDocModal(null)}>
        <DialogContent onClose={() => setDocModal(null)}>
          <DialogHeader>
            <DialogTitle>{docModal?.id ? "Edit Doctor" : "Add Doctor"}</DialogTitle>
          </DialogHeader>
          {docModal && (
            <form onSubmit={handleSaveDoctor} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label>Doctor Name *</Label>
                <Input
                  value={docModal.name ?? ""}
                  onChange={(e) => setDocModal({ ...docModal, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Qualifications</Label>
                  <Input
                    value={docModal.qualifications ?? ""}
                    onChange={(e) => setDocModal({ ...docModal, qualifications: e.target.value })}
                    placeholder="MBBS, MD (General)"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Specialization</Label>
                  <Input
                    value={docModal.specialization ?? ""}
                    onChange={(e) => setDocModal({ ...docModal, specialization: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Registration No</Label>
                  <Input
                    value={docModal.registration_no ?? ""}
                    onChange={(e) => setDocModal({ ...docModal, registration_no: e.target.value })}
                    placeholder="TSMC-22345"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Consultation Fee (₹) *</Label>
                  <Input
                    type="number"
                    min={0}
                    value={docModal.consultation_fee ?? 0}
                    onChange={(e) => setDocModal({ ...docModal, consultation_fee: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <Label>Active at OP Counter</Label>
                <Switch
                  checked={docModal.is_active ?? true}
                  onCheckedChange={(v) => setDocModal({ ...docModal, is_active: v })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDocModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingDoc}>
                  {savingDoc && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Doctor
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Lab Test Dialog */}
      <Dialog open={Boolean(testModal)} onOpenChange={(o) => !o && setTestModal(null)}>
        <DialogContent onClose={() => setTestModal(null)}>
          <DialogHeader>
            <DialogTitle>{testModal?.id ? "Edit Lab Test" : "Add Lab Test"}</DialogTitle>
          </DialogHeader>
          {testModal && (
            <form onSubmit={handleSaveTest} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Shortcut *</Label>
                  <Input
                    value={testModal.short_code ?? ""}
                    onChange={(e) => setTestModal({ ...testModal, short_code: e.target.value })}
                    placeholder="CUE"
                    className="uppercase font-mono"
                    required
                  />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>Full Test Name *</Label>
                  <Input
                    value={testModal.full_name ?? ""}
                    onChange={(e) => setTestModal({ ...testModal, full_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Input
                    value={testModal.category ?? ""}
                    onChange={(e) => setTestModal({ ...testModal, category: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Sample</Label>
                  <Input
                    value={testModal.sample_type ?? ""}
                    onChange={(e) => setTestModal({ ...testModal, sample_type: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Price (₹) *</Label>
                  <Input
                    type="number"
                    min={0}
                    value={testModal.price ?? 0}
                    onChange={(e) => setTestModal({ ...testModal, price: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <Label>Active</Label>
                <Switch
                  checked={testModal.is_active ?? true}
                  onCheckedChange={(v) => setTestModal({ ...testModal, is_active: v })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTestModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingTest}>
                  {savingTest && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Test
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Medicine Dialog */}
      <Dialog open={Boolean(medModal)} onOpenChange={(o) => !o && setMedModal(null)}>
        <DialogContent onClose={() => setMedModal(null)}>
          <DialogHeader>
            <DialogTitle>{medModal?.id ? "Edit Medicine" : "Add Medicine"}</DialogTitle>
          </DialogHeader>
          {medModal && (
            <form onSubmit={handleSaveMed} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <Label>Medicine Name *</Label>
                  <Input
                    value={medModal.name ?? ""}
                    onChange={(e) => setMedModal({ ...medModal, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Form</Label>
                  <Select
                    value={medModal.form ?? "TAB"}
                    onChange={(e) => setMedModal({ ...medModal, form: e.target.value })}
                  >
                    {["TAB", "SYR", "CAP", "INJ", "OINT", "DROP", "POWDER", "GEL", "INH", "OTHER"].map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Generic / Salt</Label>
                  <Input
                    value={medModal.generic_name ?? ""}
                    onChange={(e) => setMedModal({ ...medModal, generic_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Strength</Label>
                  <Input
                    value={medModal.strength ?? ""}
                    onChange={(e) => setMedModal({ ...medModal, strength: e.target.value })}
                    placeholder="650 mg / 100 ml"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>MRP (₹) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min={0}
                    value={medModal.mrp ?? 0}
                    onChange={(e) => setMedModal({ ...medModal, mrp: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>GST %</Label>
                  <Input
                    type="number"
                    step="0.5"
                    min={0}
                    max={28}
                    value={medModal.gst_percent ?? 12}
                    onChange={(e) => setMedModal({ ...medModal, gst_percent: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Stock Qty *</Label>
                  <Input
                    type="number"
                    min={0}
                    value={medModal.stock_qty ?? 0}
                    onChange={(e) => setMedModal({ ...medModal, stock_qty: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Reorder At</Label>
                  <Input
                    type="number"
                    min={0}
                    value={medModal.reorder_level ?? 10}
                    onChange={(e) => setMedModal({ ...medModal, reorder_level: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Batch No</Label>
                  <Input
                    value={medModal.batch_no ?? ""}
                    onChange={(e) => setMedModal({ ...medModal, batch_no: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Expiry Date</Label>
                  <Input
                    type="date"
                    value={medModal.expiry_date ?? ""}
                    onChange={(e) => setMedModal({ ...medModal, expiry_date: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMedModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingMed}>
                  {savingMed && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Medicine
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
