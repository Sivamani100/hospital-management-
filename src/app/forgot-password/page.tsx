"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      // Non-enumeration: ALWAYS show identical success message
      setSent(true);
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
              <h1 className="text-lg font-semibold">Reset password</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Enter your staff email to receive a single-use reset link.
              </p>
            </div>
            {sent ? (
              <div className="flex items-start gap-2.5 rounded-md border border-brand-teal/25 bg-brand-teal-soft p-3.5 text-xs text-brand-teal">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  If an active staff account matches that email, a password reset link has been sent. Please check your inbox.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="fp-email">Staff email</Label>
                  <Input
                    id="fp-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@swethahospitals.com"
                    required
                    autoFocus
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send reset link
                </Button>
              </form>
            )}
            <Link href="/login" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
