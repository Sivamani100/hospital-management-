"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export default function TwoFactorVerifyPage() {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: factors, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) { setError(listErr.message); return; }
      const totp = factors?.totp?.[0];
      if (!totp) {
        router.push("/account/security");
        return;
      }
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId: totp.id });
      if (chErr) { setError(chErr.message); return; }
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: totp.id,
        challengeId: challenge.id,
        code: code.trim(),
      });
      if (verErr) {
        setError("Invalid 6-digit authenticator code. Try again.");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-8 object-contain" />
        </div>
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-brand-teal">
              <ShieldCheck className="h-5 w-5" />
              <h1 className="text-lg font-semibold text-foreground">Two-factor verification</h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter the 6-digit code from your authenticator app (Google Authenticator / Authy).
            </p>
            {error && <Alert variant="destructive">{error}</Alert>}
            <form onSubmit={handleVerify} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="mfa-code">6-digit code</Label>
                <Input
                  id="mfa-code"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="text-center font-mono text-lg tracking-[0.4em] tabular-nums"
                  required
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify &amp; continue
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
