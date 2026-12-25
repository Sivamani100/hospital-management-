import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/shared/kpi-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RefNoPill } from "@/components/status-badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function loadLabCriticalAndTat() {
  const supabase = await createClient();
  const nowMs = Date.now();
  const [criticalRes, ordersRes] = await Promise.all([
    supabase
      .from("lab_reports")
      .select("id, lab_order_id, title, report_date, notes, patients(ref_no, name, phone)")
      .eq("is_critical", true)
      .order("report_date", { ascending: false })
      .limit(50),
    supabase
      .from("lab_orders")
      .select("id, order_number, status, created_at, completed_at, patients(ref_no, name)")
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const criticals = (criticalRes.data ?? []) as unknown as {
    id: string;
    lab_order_id: string;
    title: string;
    report_date: string;
    notes: string | null;
    patients: { ref_no: string; name: string; phone: string } | null;
  }[];

  const orders = (ordersRes.data ?? []) as unknown as {
    id: string;
    order_number: string;
    status: string;
    created_at: string;
    completed_at: string | null;
    patients: { ref_no: string; name: string } | null;
  }[];

  const completedWithTat = orders
    .filter((o) => o.status === "completed" && o.completed_at)
    .map((o) => ({
      ...o,
      tatMin: Math.max(0, Math.round((new Date(o.completed_at!).getTime() - new Date(o.created_at).getTime()) / 60000)),
    }));
  const avgTat = completedWithTat.length
    ? Math.round(completedWithTat.reduce((s, o) => s + o.tatMin, 0) / completedWithTat.length)
    : 0;
  const overdue = orders.filter(
    (o) => (o.status === "sent" || o.status === "in_progress") && nowMs - new Date(o.created_at).getTime() > 2 * 3600_000
  );

  return { criticals, completedCount: completedWithTat.length, avgTat, overdue };
}

export default async function LabCriticalPage() {
  const { staff, notices, navCounts } = await requireStaff(["lab_tech"]);
  const { criticals, completedCount, avgTat, overdue } = await loadLabCriticalAndTat();

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Critical Values & Lab TAT">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <KpiCard label="Critical Reports" value={criticals.length} tone={criticals.length > 0 ? "destructive" : "teal"} icon={AlertTriangle} />
          <KpiCard label="Overdue Orders (>2h)" value={overdue.length} tone={overdue.length > 0 ? "orange" : "teal"} icon={Clock} />
          <KpiCard label="Avg Turnaround (min)" value={avgTat} hint={`${completedCount} completed orders`} icon={CheckCircle2} className="col-span-2 lg:col-span-1" />
        </div>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Critical Diagnostic Findings ({criticals.length})
            </CardTitle>
          </CardHeader>
          {criticals.length === 0 ? (
            <CardContent className="p-8 text-center text-xs text-muted-foreground">
              Zero reports flagged critical.
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Finding</TableHead>
                  <TableHead className="hidden md:table-cell">Reported</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {criticals.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      {c.patients && (
                        <div className="flex items-center gap-2">
                          <RefNoPill refNo={c.patients.ref_no} />
                          <span className="text-xs font-medium">{c.patients.name}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="destructive" className="mr-1.5 text-[10px]">Critical</Badge>
                      <span className="font-medium">{c.title}</span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                      {formatDateTime(c.report_date)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/lab/orders/${c.lab_order_id}`}>Open Order</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-orange" />
              Overdue Queue (&gt; 2 hours pending)
            </CardTitle>
          </CardHeader>
          {overdue.length === 0 ? (
            <CardContent className="p-8 text-center text-xs text-muted-foreground">
              All pending orders are within the 2-hour turnaround target.
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Waiting Since</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overdue.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs font-semibold">{o.order_number}</TableCell>
                    <TableCell>{o.patients && <span className="text-xs">#{o.patients.ref_no} {o.patients.name}</span>}</TableCell>
                    <TableCell className="text-xs text-brand-orange tabular-nums">{formatDateTime(o.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm"><Link href={`/lab/orders/${o.id}`}>Process</Link></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
