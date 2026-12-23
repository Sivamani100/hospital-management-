import Link from "next/link";
import { AlertTriangle, ClipboardCheck } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BillTypeBadge, RefNoPill } from "@/components/status-badge";
import { formatDateTime, formatINRStrict } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  const { staff, notices } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [pendingBillsRes, varianceShiftsRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, bill_type, grand_total, created_at, patients(ref_no, name)")
      .eq("payment_status", "pending")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("cash_shifts")
      .select("id, department, variance, closed_at, staff_profiles(full_name)")
      .eq("status", "closed")
      .neq("variance", 0)
      .order("closed_at", { ascending: false })
      .limit(20),
  ]);

  const pendingBills = (pendingBillsRes.data ?? []) as unknown as {
    id: string;
    bill_number: string;
    bill_type: string;
    grand_total: number;
    created_at: string;
    patients: { ref_no: string; name: string } | null;
  }[];

  const varianceShifts = (varianceShiftsRes.data ?? []) as unknown as {
    id: string;
    department: string;
    variance: number;
    closed_at: string;
    staff_profiles: { full_name: string } | null;
  }[];

  return (
    <AppShell staff={staff} notices={notices} title="Approvals & Review Queue">
      <div className="space-y-5">
        <Card>
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-brand-teal" />
              Live pending bills and cash shift variances requiring Admin review. Maker-checker <code className="font-mono">approval_requests</code> activates after migration <code className="font-mono">0006</code>.
            </span>
            <Badge variant="orange">{pendingBills.length + varianceShifts.length} items</Badge>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle>Unpaid / Pending Bills ({pendingBills.length})</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bill No</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Dept</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingBills.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">Zero pending bills awaiting collection.</TableCell></TableRow>
              ) : pendingBills.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-mono text-xs font-semibold">{b.bill_number}</TableCell>
                  <TableCell>{b.patients && <div className="flex items-center gap-2"><RefNoPill refNo={b.patients.ref_no} /><span className="text-xs font-medium">{b.patients.name}</span></div>}</TableCell>
                  <TableCell><BillTypeBadge type={b.bill_type} /></TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(b.created_at)}</TableCell>
                  <TableCell className="text-right text-xs font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline"><Link href="/admin/patients">Open Ledger</Link></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="pb-2 border-b border-border">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-brand-orange" />
              Shift Cash Variances ({varianceShifts.length})
            </CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff</TableHead>
                <TableHead>Dept</TableHead>
                <TableHead>Closed</TableHead>
                <TableHead className="text-right">Variance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {varianceShifts.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-xs text-muted-foreground">All closed shifts balanced.</TableCell></TableRow>
              ) : varianceShifts.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-xs font-medium">{s.staff_profiles?.full_name ?? "—"}</TableCell>
                  <TableCell className="text-xs uppercase text-muted-foreground">{s.department}</TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(s.closed_at)}</TableCell>
                  <TableCell className="text-right text-xs font-semibold text-brand-orange tabular-nums">{formatINRStrict(s.variance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </AppShell>
  );
}
