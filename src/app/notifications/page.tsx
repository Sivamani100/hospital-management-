import Link from "next/link";
import { AlertTriangle, Bell, Megaphone } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { staff, notices } = await requireStaff();
  const supabase = await createClient();

  const { data: criticalReports } =
    staff.role === "admin" || staff.role === "op_staff" || staff.role === "lab_tech"
      ? await supabase
          .from("lab_reports")
          .select("id, title, report_date, patients(ref_no, name)")
          .eq("is_critical", true)
          .order("report_date", { ascending: false })
          .limit(15)
      : { data: [] };

  const criticals = (criticalReports ?? []) as unknown as {
    id: string;
    title: string;
    report_date: string;
    patients: { ref_no: string; name: string } | null;
  }[];

  return (
    <AppShell staff={staff} notices={notices} title="Notifications & Alerts">
      <div className="space-y-4 max-w-3xl">
        {criticals.map((c) => (
          <Card key={c.id} className="border-brand-orange/40">
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="orange">Critical Lab Value</Badge>
                    <span className="text-xs font-mono font-semibold">#{c.patients?.ref_no}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium">{c.title} — {c.patients?.name}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">{formatDateTime(c.report_date)}</p>
                </div>
              </div>
              {c.patients && (
                <Link href={`/print/report/${c.id}`} className="text-xs font-medium text-brand-teal hover:underline shrink-0">
                  Open Report
                </Link>
              )}
            </CardContent>
          </Card>
        ))}

        {notices.map((n) => (
          <Card key={n.id}>
            <CardContent className="flex items-start gap-3 p-4">
              <Megaphone className="h-4 w-4 text-brand-teal shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={n.priority === "urgent" ? "orange" : "default"}>{n.priority}</Badge>
                  <p className="text-sm font-semibold">{n.title}</p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{n.body}</p>
              </div>
            </CardContent>
          </Card>
        ))}

        {criticals.length === 0 && notices.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center py-12 text-center">
              <Bell className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm font-medium">All caught up</p>
              <p className="text-xs text-muted-foreground">No unread critical alerts or notices right now.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
