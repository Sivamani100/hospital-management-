import { ShieldAlert } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, details, created_at, staff_profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  const logs = (data ?? []) as unknown as {
    id: string;
    action: string;
    entity_type: string;
    details: Record<string, unknown>;
    created_at: string;
    staff_profiles: { full_name: string } | null;
  }[];

  const highRisk = logs.filter((l) => /void|refund|delete|adjust/i.test(l.action));

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Security Events & High-Risk Audit">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card><CardContent className="p-4"><p className="text-[11px] text-muted-foreground">Total Audit Events</p><p className="mt-1 text-2xl font-semibold tabular-nums">{logs.length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-[11px] text-muted-foreground">High-Risk Actions</p><p className="mt-1 text-2xl font-semibold text-brand-orange tabular-nums">{highRisk.length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-[11px] text-muted-foreground">Storage Bucket</p><p className="mt-1 text-sm font-semibold text-brand-teal">Private (Signed URL)</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-[11px] text-muted-foreground">HTTP Headers</p><p className="mt-1 text-sm font-semibold text-brand-teal">CSP + HSTS + DENY</p></CardContent></Card>
        </div>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-brand-orange" />
              Live Security &amp; Audit Stream
            </CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead className="hidden lg:table-cell">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">{formatDateTime(l.created_at)}</TableCell>
                  <TableCell className="text-xs font-medium">{l.staff_profiles?.full_name ?? "System"}</TableCell>
                  <TableCell>
                    <Badge variant={/void|refund|delete/i.test(l.action) ? "orange" : "outline"} className="font-mono text-[10px]">
                      {l.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{l.entity_type}</TableCell>
                  <TableCell className="hidden lg:table-cell font-mono text-[10px] text-muted-foreground max-w-sm truncate">{JSON.stringify(l.details)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </AppShell>
  );
}
