"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Loader2, Printer, Search } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentStatusBadge, RefNoPill } from "@/components/status-badge";
import { downloadCsv } from "@/lib/csv";
import { formatDateTime, formatINRStrict } from "@/lib/utils";

export interface PharmacySaleBillRow {
  id: string;
  bill_number: string;
  grand_total: number;
  tax_total: number;
  discount: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
  patients: { ref_no: string; name: string } | null;
}

export function PharmacySalesClient({ bills }: { bills: PharmacySaleBillRow[] }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<"all" | "paid" | "pending" | "void">("all");
  const [payingId, setPayingId] = React.useState<string | null>(null);

  const filtered = bills.filter((b) => {
    if (status !== "all" && b.payment_status !== status) return false;
    const t = query.trim().toLowerCase();
    if (!t) return true;
    return (
      b.bill_number.toLowerCase().includes(t) ||
      b.patients?.ref_no.toLowerCase().includes(t) ||
      b.patients?.name.toLowerCase().includes(t)
    );
  });

  const markPaid = async (billId: string, method: "cash" | "upi" | "card") => {
    setPayingId(billId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_bill_paid", { p_bill_id: billId, p_payment_method: method });
      if (error) { toast.error(error.message); return; }
      toast.success(`Marked paid (${method.toUpperCase()})`);
      router.refresh();
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bill no, Ref No, or patient..." className="pl-9 bg-card" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-muted/60 p-0.5">
            {(["all", "paid", "pending", "void"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                  status === s ? "bg-card text-foreground border border-border/80" : "text-muted-foreground border border-transparent"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              downloadCsv(
                "swetha-pharmacy-sales.csv",
                ["Bill No", "Ref No", "Patient", "Total", "GST Incl", "Discount", "Mode", "Status", "Date"],
                filtered.map((b) => [b.bill_number, b.patients?.ref_no, b.patients?.name, b.grand_total, b.tax_total, b.discount, b.payment_method, b.payment_status, b.created_at])
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <ul className="divide-y divide-border sm:hidden">
          {filtered.map((b) => (
            <li key={b.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">{b.bill_number}</Link>
                  {b.patients && <p className="text-sm font-medium mt-0.5">#{b.patients.ref_no} · {b.patients.name}</p>}
                </div>
                <p className="text-sm font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <PaymentStatusBadge status={b.payment_status} />
                <div className="flex gap-1.5">
                  {b.payment_status === "pending" && (
                    <>
                      <Button size="sm" variant="default" disabled={payingId === b.id} onClick={() => markPaid(b.id, "cash")}>Cash</Button>
                      <Button size="sm" variant="outline" disabled={payingId === b.id} onClick={() => markPaid(b.id, "upi")}>UPI</Button>
                      <Button size="sm" variant="outline" disabled={payingId === b.id} onClick={() => markPaid(b.id, "card")}>Card</Button>
                    </>
                  )}
                  <Button asChild size="sm" variant="outline"><Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden sm:block">
          <Table>
            <TableHeader><TableRow><TableHead>Bill No</TableHead><TableHead>Patient</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">GST Incl.</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filtered.map((b) => (
                <TableRow key={b.id}>
                  <TableCell><Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">{b.bill_number}</Link></TableCell>
                  <TableCell>{b.patients && <div className="flex items-center gap-2"><RefNoPill refNo={b.patients.ref_no} /><span className="text-xs font-medium">{b.patients.name}</span></div>}</TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(b.created_at)}</TableCell>
                  <TableCell><PaymentStatusBadge status={b.payment_status} /></TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground tabular-nums">{formatINRStrict(b.tax_total)}</TableCell>
                  <TableCell className="text-right text-xs font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      {b.payment_status === "pending" && (
                        <>
                          <Button size="sm" variant="default" disabled={payingId === b.id} onClick={() => markPaid(b.id, "cash")}>
                            {payingId === b.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Cash
                          </Button>
                          <Button size="sm" variant="outline" disabled={payingId === b.id} onClick={() => markPaid(b.id, "upi")}>UPI</Button>
                          <Button size="sm" variant="outline" disabled={payingId === b.id} onClick={() => markPaid(b.id, "card")}>Card</Button>
                        </>
                      )}
                      <Button asChild size="sm" variant="outline"><Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
