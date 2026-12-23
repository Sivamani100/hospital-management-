import Link from "next/link";
import { HelpCircle, LifeBuoy, Phone } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  const { staff, notices } = await requireStaff();
  return (
    <AppShell staff={staff} notices={notices} title="Support & Feedback">
      <div className="grid gap-4 max-w-3xl md:grid-cols-2">
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-brand-teal font-semibold text-sm">
              <LifeBuoy className="h-4 w-4" />
              Tickets &amp; Complaints Desk
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Persistent threaded support tickets (`tickets` / `ticket_messages`) are defined in migration <code>supabase/migrations/0006_scalable_his_rbac_governance.sql</code>. Apply that migration to activate live ticket creation and admin replies.
            </p>
            <Badge variant="outline">Awaiting Migration 0006</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-brand-ink font-semibold text-sm">
              <Phone className="h-4 w-4 text-brand-orange" />
              Immediate Counter Assistance
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Check the Help Center guides or contact your Hospital Administrator directly for urgent billing corrections, password resets, or printer issues.
            </p>
            <div className="flex gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/help"><HelpCircle className="h-3.5 w-3.5" /> Guides</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/faq">FAQ</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
