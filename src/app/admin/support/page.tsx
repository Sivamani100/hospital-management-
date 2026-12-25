import Link from "next/link";
import { Mail, Megaphone, Phone, ShieldAlert, Users } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const { staff, settings, notices, navCounts } = await requireStaff(["admin"]);
  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Staff Support & Escalations">
      <div className="space-y-5 max-w-3xl">
        <Card>
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Hospital Administration Helpdesk</CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid gap-3 sm:grid-cols-2 text-xs">
            <div className="flex items-center gap-2.5 rounded-md border border-border bg-muted/30 p-3">
              <Phone className="h-4 w-4 text-brand-teal shrink-0" />
              <div>
                <p className="text-muted-foreground">Desk Contact</p>
                <p className="font-semibold tabular-nums">{settings.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-md border border-border bg-muted/30 p-3">
              <Mail className="h-4 w-4 text-brand-teal shrink-0" />
              <div>
                <p className="text-muted-foreground">Admin Email</p>
                <p className="font-semibold">{settings.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <Megaphone className="h-4 w-4 text-brand-teal" />
              <p className="text-sm font-semibold">Broadcast Notice</p>
              <p className="text-xs text-muted-foreground">Send urgent updates to OP, Lab, or Pharmacy desks.</p>
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link href="/admin/announcements">Open Notices</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <Users className="h-4 w-4 text-brand-teal" />
              <p className="text-sm font-semibold">Staff Access</p>
              <p className="text-xs text-muted-foreground">Activate, deactivate, or reassign counter roles.</p>
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link href="/admin/staff">Manage Staff</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <ShieldAlert className="h-4 w-4 text-brand-orange" />
              <p className="text-sm font-semibold">Audit Trail</p>
              <p className="text-xs text-muted-foreground">Inspect bill voids, refunds, and stock adjustments.</p>
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link href="/admin/security">Open Security</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
