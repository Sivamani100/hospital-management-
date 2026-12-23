"use client";

import * as React from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import { PublicChrome } from "@/components/public-chrome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function DeleteAccountRequestPage() {
  const [email, setEmail] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <PublicChrome>
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-brand-ink">
              <Trash2 className="h-5 w-5 text-brand-orange" />
              <h1 className="text-lg font-semibold">Account Deletion Request</h1>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Submit a request to deactivate your staff login and remove personal profile details. Medical receipts and audit logs remain retained as required by healthcare law.
            </p>
            {submitted ? (
              <div className="flex items-start gap-2.5 rounded-md border border-brand-teal/25 bg-brand-teal-soft p-3.5 text-xs text-brand-teal">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Request received</p>
                  <p className="mt-0.5">If an account matches that email, the Hospital Administrator will verify and process deactivation (requires migration <code>0006</code> for persistent ticket queue).</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="del-email">Account Email *</Label>
                  <Input id="del-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@swethahospitals.com" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="del-reason">Reason (optional)</Label>
                  <Textarea id="del-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Leaving hospital / duplicate account" />
                </div>
                <Button type="submit" variant="orange" className="w-full">
                  Submit Deletion Request
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </PublicChrome>
  );
}
