"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { checkPasswordStrength } from "@/lib/password";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [pw, setPw] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const strength = checkPasswordStrength(pw);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!strength.valid) {
      setError(strength.issues[0] ?? "Choose a stronger password");
      return;
    }
    if (pw !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password: pw });
      if (err) {
        setError(err.message);
        return;
      }
      router.push("/auth/password-changed");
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
            <div>
              <h1 className="text-lg font-semibold">Set new password</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Minimum 12 characters with upper, lower, number, and symbol.
              </p>
            </div>
            {error && <Alert variant="destructive">{error}</Alert>}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="np-pw">New password</Label>
                <div className="relative">
                  <Input
                    id="np-pw"
                    type={show ? "text" : "password"}
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {pw.length > 0 && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1 rounded-full ${
                            strength.score >= lvl
                              ? strength.score >= 3
                                ? "bg-brand-teal"
                                : "bg-brand-orange"
                              : "bg-muted"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Strength: <strong className="text-foreground">{strength.label}</strong>
                      {strength.issues[0] ? ` · ${strength.issues[0]}` : ""}
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="np-confirm">Confirm new password</Label>
                <Input
                  id="np-confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy || !strength.valid}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Update password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
