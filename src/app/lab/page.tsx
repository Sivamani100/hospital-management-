import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { LabQueueClient } from "@/components/lab/lab-queue-client";
import type { LabOrderWithDetails } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function LabPage() {
  const { staff, notices, navCounts } = await requireStaff(["lab_tech"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("lab_orders")
    .select(
      "*, patients(id, ref_no, name, age, gender, phone), lab_order_items(*), lab_reports(*), bills(id, bill_number, grand_total, payment_status, payment_method)"
    )
    .in("status", ["sent", "in_progress", "completed"])
    .order("sent_at", { ascending: false, nullsFirst: false })
    .limit(100);

  const orders = (data ?? []) as unknown as LabOrderWithDetails[];

  const stats = {
    pendingCount: orders.filter((o) => o.status === "sent").length,
    inProgressCount: orders.filter((o) => o.status === "in_progress").length,
    completedCount: orders.filter((o) => o.status === "completed").length,
    reportsUploaded: orders.reduce((s, o) => s + (o.lab_reports?.length ?? 0), 0),
  };

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Laboratory Queue"
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-md border border-brand-teal/20 bg-brand-teal-soft px-2.5 py-1 text-[11px] font-medium text-brand-teal">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" />
          Live Sync
        </span>
      }
    >
      <LabQueueClient initialOrders={orders} stats={stats} />
    </AppShell>
  );
}
