import Link from "next/link";
import { FileDown } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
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

export default async function HistoryPage() {
  const { staff, notices, navCounts } = await requireStaff();
  const supabase = await createClient();

  const { data: bills } = await supabase
    .from("bills")
    .select("id, bill_number, bill_type, grand_total, created_at, patients(ref_no, name)")
    .eq("created_by", staff.id)
    .order("created_at", { ascending: false })
    .limit(40);

  const rows = (bills ?? []) as unknown as {
    id: string;
    bill_number: string;
    bill_type: string;
    grand_total: number;
    created_at: string;
    patients: { ref_no: string; name: string } | null;
  }[];

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="My Recent Activity"
      actions={
        <Button asChild size="sm" variant="orange">
          <Link href={`/print/staff/${staff.id}`}>
            <FileDown className="h-3.5 w-3.5" />
            Download Full Activity PDF
          </Link>
        </Button>
      }
    >
      <Card className="overflow-hidden">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle>Bills Created by You ({rows.length})</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bill No</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Time</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-xs text-muted-foreground">
                  No recent bills created under this login yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    <Link href={`/print/bill/${r.id}`} className="hover:text-brand-teal hover:underline">
                      {r.bill_number}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {r.patients && (
                      <div className="flex items-center gap-2">
                        <RefNoPill refNo={r.patients.ref_no} />
                        <span className="text-xs font-medium">{r.patients.name}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell><BillTypeBadge type={r.bill_type} /></TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(r.created_at)}</TableCell>
                  <TableCell className="text-right text-xs font-semibold tabular-nums">{formatINRStrict(r.grand_total)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </AppShell>
  );
}
