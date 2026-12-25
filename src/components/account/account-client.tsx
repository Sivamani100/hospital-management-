"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, Loader2, Printer, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { checkPasswordStrength } from "@/lib/password";
import { usePrefs, type ThemeMode } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/lib/utils";
import type { StaffProfile } from "@/types/hospital";

export function AccountClient({ staff }: { staff: StaffProfile }) {
  const router = useRouter();
  const { theme, setTheme, lang, setLang } = usePrefs();

  // Profile
  const [fullName, setFullName] = React.useState(staff.full_name);
  const [phone, setPhone] = React.useState(staff.phone ?? "");
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Password
  const [newPw, setNewPw] = React.useState("");
  const [savingPw, setSavingPw] = React.useState(false);
  const strength = checkPasswordStrength(newPw);

  // MFA (TOTP)
  const [mfaFactors, setMfaFactors] = React.useState<{ id: string; friendly_name?: string; status: string }[]>([]);
  const [enrolling, setEnrolling] = React.useState<{ id: string; qr: string; secret: string } | null>(null);
  const [totpCode, setTotpCode] = React.useState("");
  const [mfaBusy, setMfaBusy] = React.useState(false);

  React.useEffect(() => {
    const supabase = createClient();
    supabase.auth.mfa.listFactors().then(({ data }) => {
      setMfaFactors(data?.totp ?? []);
    });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const supabase = createClient();
      const { data: updatedRows, error } = await supabase
        .from("staff_profiles")
        .update({ full_name: fullName.trim(), phone: phone.trim() || null })
        .eq("id", staff.id)
        .select("id");
      if (error || !updatedRows || updatedRows.length === 0) {
        toast.error(
          error?.message ||
            "Profile directory is Admin-managed until Migration 0010 is applied. Ask Admin to update your staff details."
        );
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strength.valid) {
      toast.error(strength.issues[0] ?? "Password does not meet security policy");
      return;
    }
    setSavingPw(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) { toast.error(error.message); return; }
      toast.success("Password updated successfully");
      setNewPw("");
    } finally {
      setSavingPw(false);
    }
  };

  const handleEnrollMfa = async () => {
    setMfaBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Swetha-${staff.role}`,
      });
      if (error || !data) { toast.error(error?.message ?? "Could not start 2FA enrollment"); return; }
      setEnrolling({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } finally {
      setMfaBusy(false);
    }
  };

  const handleVerifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrolling) return;
    setMfaBusy(true);
    try {
      const supabase = createClient();
      const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId: enrolling.id });
      if (chErr) { toast.error(chErr.message); return; }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: enrolling.id,
        challengeId: ch.id,
        code: totpCode.trim(),
      });
      if (verErr) { toast.error("Invalid 6-digit code"); return; }
      toast.success("Two-factor authentication enabled");
      setEnrolling(null);
      setTotpCode("");
      const { data: factors } = await supabase.auth.mfa.listFactors();
      setMfaFactors(factors?.totp ?? []);
    } finally {
      setMfaBusy(false);
    }
  };

  const handleDownloadData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      staff_profile: staff,
      preferences: { theme, lang },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `swetha-my-account-${staff.role}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Tabs defaultValue="profile">
      <TabsList>
        <TabsTrigger value="profile">{lang === "te" ? "ప్రొఫైల్" : "Profile"}</TabsTrigger>
        <TabsTrigger value="security">{lang === "te" ? "భద్రత & 2FA" : "Security & 2FA"}</TabsTrigger>
        <TabsTrigger value="preferences">{lang === "te" ? "థీమ్ & భాష" : "Theme & Language"}</TabsTrigger>
        <TabsTrigger value="privacy">{lang === "te" ? "గోప్యత & డేటా" : "Privacy & Data"}</TabsTrigger>
      </TabsList>

      <TabsContent value="profile">
        <Card className="w-full max-w-3xl">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Staff Profile</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Email (login ID)</Label>
                <Input value={staff.email} disabled />
              </div>
              <div className="space-y-1.5">
                <Label>Assigned Role</Label>
                <div><Badge variant="default">{ROLE_LABELS[staff.role]}</Badge></div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acc-name">Full Name</Label>
                <Input id="acc-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acc-phone">Phone</Label>
                <Input id="acc-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="security" className="grid gap-5 lg:grid-cols-2">
        <Card className="w-full">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Change Password (12+ characters)</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">New Password</Label>
                <Input id="new-pw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required />
                {newPw && (
                  <p className="text-[11px] text-muted-foreground">
                    Strength: <strong>{strength.label}</strong>{strength.issues[0] ? ` · ${strength.issues[0]}` : ""}
                  </p>
                )}
              </div>
              <Button type="submit" disabled={savingPw || !strength.valid}>
                {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="w-full">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-teal" />
              Two-Factor Authentication (TOTP)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {mfaFactors.some((f) => f.status === "verified") ? (
              <div className="flex items-center justify-between rounded-md border border-brand-teal/25 bg-brand-teal-soft px-3.5 py-2.5 text-xs text-brand-teal font-medium">
                <span>TOTP Authenticator is active on this account.</span>
                <Badge variant="solid">Enabled</Badge>
              </div>
            ) : enrolling ? (
              <form onSubmit={handleVerifyEnroll} className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  Scan this QR code in Google Authenticator or Authy, then enter the 6-digit code.
                </p>
                <div className="flex justify-center rounded-md border border-border bg-card p-4">
                  <img src={enrolling.qr} alt="2FA QR code" className="h-44 w-44" />
                </div>
                <p className="break-all rounded bg-muted px-3 py-2 font-mono text-[11px] text-muted-foreground">
                  Manual secret: {enrolling.secret}
                </p>
                <div className="flex gap-2">
                  <Input
                    inputMode="numeric"
                    maxLength={6}
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="font-mono tracking-widest text-center"
                    required
                  />
                  <Button type="submit" disabled={mfaBusy || totpCode.length !== 6}>Verify</Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  {staff.role === "admin"
                    ? "Two-factor authentication is strongly recommended and mandatory for Administrator accounts."
                    : "Protect your staff account with an authenticator app."}
                </p>
                <Button onClick={handleEnrollMfa} disabled={mfaBusy}>
                  {mfaBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Set Up Authenticator (2FA)
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="preferences">
        <Card className="w-full max-w-3xl">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Appearance &amp; Language</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-5">
            <div className="space-y-2">
              <Label>Theme</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["light", "dark", "system"] as ThemeMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTheme(m)}
                    className={`rounded-md border px-3 py-2.5 text-xs font-medium capitalize cursor-pointer ${
                      theme === m
                        ? "border-brand-teal bg-brand-teal-soft text-brand-teal"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Language</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "en" as const, label: "English" },
                  { id: "te" as const, label: "తెలుగు (Telugu)" },
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLang(l.id)}
                    className={`rounded-md border px-3 py-2.5 text-xs font-medium cursor-pointer ${
                      lang === l.id
                        ? "border-brand-teal bg-brand-teal-soft text-brand-teal"
                        : "border-border bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="privacy">
        <Card className="w-full max-w-3xl">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle>Data Export &amp; Account Privacy</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Download a JSON copy of your staff profile and interface preferences. Patient records belong strictly to Swetha Hospitals and follow statutory retention rules.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href={`/print/staff/${staff.id}`}>
                  <Printer className="h-3.5 w-3.5" />
                  {t(lang, "download_pdf")}
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadData}>
                <Download className="h-3.5 w-3.5" />
                Download JSON
              </Button>
              <Button asChild variant="ghost" size="sm" className="text-destructive">
                <Link href="/account/delete-request">Request Account Deletion</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
