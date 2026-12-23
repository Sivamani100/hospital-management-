import { LifeBuoy } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const { staff, notices } = await requireStaff(["admin"]);
  return (
    <AppShell staff={staff} notices={notices} title="Support Desk & Complaints">
      <Card className="max-w-2xl">
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-2 text-brand-teal font-semibold">
            <LifeBuoy className="h-5 w-5" />
            Ticket &amp; Complaint Management Desk
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            This console connects to <code>tickets</code>, <code>ticket_messages</code>, <code>feedback</code>, <code>abuse_reports</code>, and <code>message_templates</code> defined in <code className="font-mono">supabase/migrations/0006_scalable_his_rbac_governance.sql</code>. Once that migration is applied, staff tickets, priority queues, SLA timers, internal notes, and template replies appear here live.
          </p>
          <Badge variant="outline">Awaiting Migration 0006</Badge>
        </CardContent>
      </Card>
    </AppShell>
  );
}
