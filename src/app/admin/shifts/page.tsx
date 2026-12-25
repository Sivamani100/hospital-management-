import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminShiftsClient,
  type ShiftAuditRow,
} from "@/components/admin/admin-shifts-client";

export const dynamic = "force-dynamic";

export default async function AdminShiftsPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("cash_shifts")
    .select("*, staff_profiles(full_name, role)")
    .order("opened_at", { ascending: false })
    .limit(200);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Counter Shift Oversight">
      <AdminShiftsClient shifts={(data ?? []) as unknown as ShiftAuditRow[]} />
    </AppShell>
  );
}
