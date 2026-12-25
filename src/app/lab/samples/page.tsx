import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { LabSamplesClient } from "@/components/lab/lab-samples-client";
import type { LabOrderWithDetails } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function LabSamplesPage() {
  const { staff, notices, navCounts } = await requireStaff(["lab_tech"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("lab_orders")
    .select("*, patients(id, ref_no, name, age, gender, phone), lab_order_items(*), lab_reports(*), bills(id, bill_number, grand_total, payment_status, payment_method)")
    .in("status", ["sent", "in_progress"])
    .order("sent_at", { ascending: true });

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Sample Collection Tracker">
      <LabSamplesClient orders={(data ?? []) as unknown as LabOrderWithDetails[]} />
    </AppShell>
  );
}
