"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Save, Sliders } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { FEATURE_FLAGS } from "@/config/feature-flags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { HospitalSettings } from "@/types/hospital";

export function AdminSettingsClient({ settings }: { settings: HospitalSettings }) {
  const router = useRouter();
  const [form, setForm] = React.useState({
    hospital_name: settings.hospital_name,
    tagline: settings.tagline,
    address_line_1: settings.address_line_1,
    address_line_2: settings.address_line_2,
    address_line_3: settings.address_line_3,
    phone: settings.phone,
    email: settings.email,
    gstin: settings.gstin,
    drug_license_no: settings.drug_license_no,
    default_bill_format: settings.default_bill_format,
    bill_footer: settings.bill_footer,
  });
  const [busy, setBusy] = React.useState(false);
  const [savedAt, setSavedAt] = React.useState<string | null>(null);

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedAt(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.hospital_name.trim()) {
      toast.error("Hospital name is required");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("hospital_settings")
        .update({
          hospital_name: form.hospital_name.trim(),
          tagline: form.tagline.trim(),
          address_line_1: form.address_line_1.trim(),
          address_line_2: form.address_line_2.trim(),
          address_line_3: form.address_line_3.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          gstin: form.gstin.trim().toUpperCase(),
          drug_license_no: form.drug_license_no.trim().toUpperCase(),
          default_bill_format: form.default_bill_format,
          bill_footer: form.bill_footer.trim(),
        })
        .eq("id", settings.id);

      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Hospital settings saved — live on bills & OP sheets");
      setSavedAt(new Date().toLocaleTimeString());
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-brand-teal" />
            Hospital Identity, Letterhead &amp; Print Settings
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Changes update every OP prescription sheet, thermal/A5/A4 bill receipt, lab report header, and discharge summary immediately.
          </p>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="hs-name">Hospital Name *</Label>
                <Input id="hs-name" value={form.hospital_name} onChange={(e) => handleChange("hospital_name", e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hs-tag">Tagline</Label>
                <Input id="hs-tag" value={form.tagline} onChange={(e) => handleChange("tagline", e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="hs-a1">Address Line 1</Label>
                <Input id="hs-a1" value={form.address_line_1} onChange={(e) => handleChange("address_line_1", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hs-a2">Address Line 2</Label>
                <Input id="hs-a2" value={form.address_line_2} onChange={(e) => handleChange("address_line_2", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hs-a3">Address Line 3 (City / PIN)</Label>
                <Input id="hs-a3" value={form.address_line_3} onChange={(e) => handleChange("address_line_3", e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="hs-phone">Reception Phone</Label>
                <Input id="hs-phone" value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} className="tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hs-email">Official Email</Label>
                <Input id="hs-email" type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hs-fmt">Default Bill Print Format</Label>
                <Select
                  id="hs-fmt"
                  value={form.default_bill_format}
                  onChange={(e) => handleChange("default_bill_format", e.target.value)}
                >
                  <option value="thermal">80mm Thermal Roll</option>
                  <option value="a5">A5 Half-Sheet</option>
                  <option value="a4">A4 Full Page</option>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="hs-gst">GSTIN</Label>
                <Input id="hs-gst" value={form.gstin} onChange={(e) => handleChange("gstin", e.target.value)} className="font-mono uppercase" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hs-dl">Pharmacy Drug License No</Label>
                <Input id="hs-dl" value={form.drug_license_no} onChange={(e) => handleChange("drug_license_no", e.target.value)} className="font-mono uppercase" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hs-footer">Receipt Footer Note</Label>
              <Textarea
                id="hs-footer"
                value={form.bill_footer}
                onChange={(e) => handleChange("bill_footer", e.target.value)}
                className="min-h-[72px]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
              <div className="text-xs text-muted-foreground">
                {savedAt ? (
                  <span className="inline-flex items-center gap-1.5 text-brand-teal font-medium">
                    <Check className="h-3.5 w-3.5" /> Saved at {savedAt}
                  </span>
                ) : (
                  <span>Persisted directly to Supabase Postgres (<code className="font-mono">hospital_settings</code>).</span>
                )}
              </div>
              <Button type="submit" disabled={busy} className="w-full sm:w-auto">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Hospital Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 border-b border-border">
          <CardTitle>Module Capability Registry</CardTitle>
          <p className="text-xs text-muted-foreground">
            Active feature defaults configured in <code className="font-mono">src/config/feature-flags.ts</code>.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-border">
            {FEATURE_FLAGS.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{f.label}</p>
                  <p className="text-[11px] text-muted-foreground">{f.description}</p>
                </div>
                <Badge variant={f.defaultEnabled ? "default" : "outline"} className="shrink-0">
                  {f.defaultEnabled ? "Active" : "Optional"}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
