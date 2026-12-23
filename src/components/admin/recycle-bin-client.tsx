"use client";

import { useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatINRStrict } from "@/lib/utils";

export function RecycleBinClient({
  voidedBills,
  inactiveDoctors,
  inactiveTests,
  inactiveMeds,
}: {
  voidedBills: { id: string; bill_number: string; bill_type: string; grand_total: number; void_reason: string | null; voided_at: string | null }[];
  inactiveDoctors: { id: string; name: string; registration_no: string }[];
  inactiveTests: { id: string; short_code: string; full_name: string }[];
  inactiveMeds: { id: string; name: string; form: string }[];
}) {
  const router = useRouter();

  const restore = async (table: "doctors" | "lab_tests" | "medicines", id: string, label: string) => {
    const supabase = createClient();
    const { error } = await supabase.from(table).update({ is_active: true }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Restored ${label}`);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="p-4 text-xs text-muted-foreground flex items-center gap-2">
          <Trash2 className="h-4 w-4 text-brand-orange shrink-0" />
          Shows voided financial bills (permanent audit record) and archived/inactive catalog items ready to restore in 1 click. Full soft-delete across all entities activates with migration <code className="font-mono">0006</code>.
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="pb-2 border-b border-border"><CardTitle>Voided Bills ({voidedBills.length})</CardTitle></CardHeader>
        <Table>
          <TableHeader><TableRow><TableHead>Bill No</TableHead><TableHead>Type</TableHead><TableHead>Reason</TableHead><TableHead>Voided At</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
          <TableBody>
            {voidedBills.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-6 text-xs text-muted-foreground">No voided bills.</TableCell></TableRow>
            ) : voidedBills.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-mono text-xs font-semibold">{b.bill_number}</TableCell>
                <TableCell><Badge variant="outline" className="uppercase">{b.bill_type}</Badge></TableCell>
                <TableCell className="text-xs text-muted-foreground">{b.void_reason ?? "—"}</TableCell>
                <TableCell className="text-xs tabular-nums text-muted-foreground">{formatDateTime(b.voided_at)}</TableCell>
                <TableCell className="text-right text-xs font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: "Archived Doctors", items: inactiveDoctors.map((d) => ({ id: d.id, label: d.name, sub: d.registration_no })), table: "doctors" as const },
          { title: "Archived Lab Tests", items: inactiveTests.map((t) => ({ id: t.id, label: t.short_code, sub: t.full_name })), table: "lab_tests" as const },
          { title: "Archived Medicines", items: inactiveMeds.map((m) => ({ id: m.id, label: m.name, sub: m.form })), table: "medicines" as const },
        ].map((grp) => (
          <Card key={grp.title}>
            <CardHeader className="pb-2 border-b border-border"><CardTitle>{grp.title} ({grp.items.length})</CardTitle></CardHeader>
            <CardContent className="p-3">
              {grp.items.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">Empty</p>
              ) : (
                <ul className="divide-y divide-border">
                  {grp.items.map((it) => (
                    <li key={it.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{it.label}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{it.sub}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => restore(grp.table, it.id, it.label)}>
                        <RotateCcw className="h-3 w-3" /> Restore
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
