"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, TestTube2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { RefNoPill } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { formatDateTime } from "@/lib/utils";
import type { LabOrderWithDetails } from "@/types/hospital";

export function LabSamplesClient({ orders }: { orders: LabOrderWithDetails[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const awaiting = orders.filter((o) => !o.sample_collected_at && o.status !== "completed");
  const collected = orders.filter((o) => Boolean(o.sample_collected_at) && o.status !== "completed");

  const collect = async (orderId: string) => {
    setBusyId(orderId);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_lab_sample_collected", { p_lab_order_id: orderId });
      if (error) { toast.error(error.message); return; }
      toast.success("Sample collection logged");
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Awaiting Sample Collection ({awaiting.length})</h2>
          <Badge variant="orange">Action Needed</Badge>
        </div>
        {awaiting.length === 0 ? (
          <EmptyState icon={TestTube2} title="No pending samples" description="All active lab orders have samples collected." />
        ) : awaiting.map((o) => (
          <Card key={o.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    {o.patients && <RefNoPill refNo={o.patients.ref_no} />}
                    <span className="text-sm font-semibold">{o.patients?.name}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">{o.order_number} · {formatDateTime(o.sent_at ?? o.created_at)}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {o.lab_order_items.map((it) => (
                  <Badge key={it.id} variant="outline" className="font-mono">{it.test_code_snapshot}</Badge>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={busyId === o.id} onClick={() => collect(o.id)}>
                  {busyId === o.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TestTube2 className="h-3.5 w-3.5" />}
                  Mark Sample Collected
                </Button>
                <Button asChild size="sm" variant="outline"><Link href={`/lab/orders/${o.id}`}>Open Order</Link></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Collected &amp; Processing ({collected.length})</h2>
          <Badge variant="default">In Lab</Badge>
        </div>
        {collected.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="No samples currently processing" />
        ) : collected.map((o) => (
          <Card key={o.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {o.patients && <RefNoPill refNo={o.patients.ref_no} />}
                  <span className="text-sm font-semibold truncate">{o.patients?.name}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">Collected {formatDateTime(o.sample_collected_at)}</p>
              </div>
              <Button asChild size="sm"><Link href={`/lab/orders/${o.id}`}>Upload Report</Link></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
