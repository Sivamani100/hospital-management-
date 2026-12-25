import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminApprovalsClient,
  type PendingBillItem,
  type VarianceShiftItem,
} from "@/components/admin/admin-approvals-client";

export const dynamic = "force-dynamic";

export default async function AdminApprovalsPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [pendingBillsRes, varianceShiftsRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, bill_type, grand_total, created_at, patients(ref_no, name)")
      .eq("payment_status", "pending")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("cash_shifts")
      .select("id, department, variance, closed_at, notes, staff_profiles(full_name)")
      .eq("status", "closed")
      .neq("variance", 0)
      .order("closed_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Approvals & Review Queue">
      <AdminApprovalsClient
        pendingBills={(pendingBillsRes.data ?? []) as unknown as PendingBillItem[]}
        varianceShifts={(varianceShiftsRes.data ?? []) as unknown as VarianceShiftItem[]}
      />
    </AppShell>
  );
}
