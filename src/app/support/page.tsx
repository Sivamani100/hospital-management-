import Link from "next/link";
import { HelpCircle, Mail, Phone } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const { staff, settings, notices, navCounts } = await requireStaff();
  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Support & Help">
      <div className="grid gap-4 max-w-3xl md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>{settings.hospital_name} Desk Support</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3 text-xs">
            <p className="text-muted-foreground leading-relaxed">
              Reach the hospital administrator directly for billing reversals, password resets, printer calibration, or role updates.
            </p>
            <div className="space-y-2 pt-1">
              <p className="flex items-center gap-2 font-medium tabular-nums">
                <Phone className="h-4 w-4 text-brand-teal" /> {settings.phone}
              </p>
              <p className="flex items-center gap-2 font-medium">
                <Mail className="h-4 w-4 text-brand-teal" /> {settings.email}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Self-Service Guides</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Step-by-step instructions for OP registration, lab report uploads, pharmacy billing, and cash shift reconciliation.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/help"><HelpCircle className="h-3.5 w-3.5" /> Help Center</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/faq">FAQ</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/account">Account Settings</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
