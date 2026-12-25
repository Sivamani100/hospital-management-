"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  FlaskConical,
  Loader2,
  RotateCcw,
  Search,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  LabStatusBadge,
  PaymentStatusBadge,
  RefNoPill,
} from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { cn, formatDateTime, normalizeRefQuery } from "@/lib/utils";
import type { LabOrderWithDetails } from "@/types/hospital";

export function LabQueueClient({
  initialOrders,
  stats,
}: {
  initialOrders: LabOrderWithDetails[];
  stats: {
    pendingCount: number;
    inProgressCount: number;
    completedCount: number;
    reportsUploaded: number;
  };
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("active");
  const [reopeningId, setReopeningId] = React.useState<string | null>(null);

  const handleReopenOrder = async (orderId: string) => {
    setReopeningId(orderId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("reopen_lab_order", {
        p_lab_order_id: orderId,
        p_reason: "Reopened from Lab Queue",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Lab order reopened — moved back to active queue");
      router.refresh();
    } finally {
      setReopeningId(null);
    }
  };

  // Realtime sync whenever OP sends a new lab order!
  React.useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("lab-queue-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lab_orders" },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lab_reports" },
        () => router.refresh()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  const filtered = React.useMemo(() => {
    const term = normalizeRefQuery(query).toLowerCase();
    return initialOrders.filter((o) => {
      if (statusFilter === "active" && !["sent", "in_progress"].includes(o.status)) {
        return false;
      }
      if (
        statusFilter !== "all" &&
        statusFilter !== "active" &&
        o.status !== statusFilter
      ) {
        return false;
      }
      if (!term) return true;
      const refMatch = o.patients?.ref_no.toLowerCase().includes(term);
      const nameMatch = o.patients?.name.toLowerCase().includes(term);
      const phoneMatch = o.patients?.phone.toLowerCase().includes(term);
      const orderMatch = o.order_number.toLowerCase().includes(term);
      const testMatch = o.lab_order_items.some(
        (it) =>
          it.test_code_snapshot.toLowerCase().includes(term) ||
          it.test_name_snapshot.toLowerCase().includes(term)
      );
      return Boolean(refMatch || nameMatch || phoneMatch || orderMatch || testMatch);
    });
  }, [initialOrders, query, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Compact Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-border border-t-2 border-t-brand-orange bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "pending_queue")}</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-orange tabular-nums">
            {stats.pendingCount}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "in_progress")}</p>
          <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
            {stats.inProgressCount}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-teal bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "completed_orders")}</p>
          <p className="mt-1.5 text-2xl font-semibold text-brand-teal dark:text-[#7ad1d0] tabular-nums">
            {stats.completedCount}
          </p>
        </div>
        <div className="rounded-lg border border-border border-t-2 border-t-brand-orange bg-card px-4 py-3.5">
          <p className="text-[11px] font-medium text-muted-foreground">{t(lang, "reports_uploaded")}</p>
          <p className="mt-1.5 text-2xl font-semibold text-foreground tabular-nums">
            {stats.reportsUploaded}
          </p>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Ref No (000101), patient name, or test code..."
            className="h-10 pl-9 bg-card"
            autoFocus
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 p-1 overflow-x-auto">
          {[
            { id: "active", label: "Active Queue" },
            { id: "sent", label: "Sent" },
            { id: "completed", label: "Completed" },
            { id: "all", label: "All" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                statusFilter === tab.id
                  ? "bg-card text-foreground border border-border/80"
                  : "text-muted-foreground hover:text-foreground border border-transparent"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Queue Table */}
      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FlaskConical}
              title={query ? "No matching lab orders" : "Queue is clear"}
              description={
                query
                  ? "Try checking the 6-digit reference number or switch filter to All."
                  : "Orders sent from OP Reception appear here automatically in real time."
              }
            />
          </div>
        ) : (
          <>
            {/* Mobile Cards (<640px) — zero horizontal scroll */}
            <ul className="divide-y divide-border sm:hidden">
              {filtered.map((o) => (
                <li key={o.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {o.patients && <RefNoPill refNo={o.patients.ref_no} />}
                        <span className="truncate text-sm font-semibold text-foreground">
                          {o.patients?.name ?? "—"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {o.order_number} · {formatDateTime(o.sent_at ?? o.created_at)}
                      </p>
                    </div>
                    <LabStatusBadge status={o.status} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {o.lab_order_items.map((it) => (
                      <Badge key={it.id} variant={it.status === "completed" ? "default" : "outline"} className="font-mono">
                        {it.test_code_snapshot}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <PaymentStatusBadge status={o.payment_status} />
                    <div className="flex items-center gap-1.5">
                      {o.status === "completed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={reopeningId === o.id}
                          onClick={() => handleReopenOrder(o.id)}
                          title="Reopen mistakenly completed order"
                        >
                          {reopeningId === o.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" />
                          )}
                          Reopen
                        </Button>
                      )}
                      <Button asChild size="sm" variant={o.status === "completed" ? "outline" : "default"}>
                        <Link href={`/lab/orders/${o.id}`}>
                          {o.status === "completed" ? "View / Upload" : "Process"}
                        </Link>
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop Table (>=640px) */}
            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref No</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Ordered Tests</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Reports</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>
                        {o.patients && <RefNoPill refNo={o.patients.ref_no} />}
                        <p className="mt-1 font-mono text-[10px] text-muted-foreground">{o.order_number}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground">{o.patients?.name ?? "—"}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {o.patients?.gender}/{o.patients?.age} · {formatDateTime(o.sent_at ?? o.created_at)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {o.lab_order_items.map((it) => (
                            <Badge key={it.id} variant={it.status === "completed" ? "default" : "outline"} className="font-mono">
                              {it.test_code_snapshot}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell><PaymentStatusBadge status={o.payment_status} /></TableCell>
                      <TableCell><LabStatusBadge status={o.status} /></TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                        {o.lab_reports.length} uploaded
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {o.status === "completed" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={reopeningId === o.id}
                              onClick={() => handleReopenOrder(o.id)}
                              title="Clicked Completed by mistake? Reopen order"
                            >
                              {reopeningId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                              Reopen
                            </Button>
                          )}
                          <Button asChild size="sm" variant={o.status === "completed" ? "outline" : "default"}>
                            <Link href={`/lab/orders/${o.id}`}>
                              {o.status === "completed" ? (<>View / Upload<ArrowUpRight className="h-3.5 w-3.5" /></>) : (<><Upload className="h-3.5 w-3.5" />Process</>)}
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
