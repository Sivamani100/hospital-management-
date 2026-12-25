import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { AccountClient } from "@/components/account/account-client";
import { KpiCard } from "@/components/shared/kpi-card";
import { Bell, Clock, ReceiptText, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { staff, notices, navCounts } = await requireStaff();
  const supabase = await createClient();

  const [billsRes, shiftRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id", { count: "exact", head: true })
      .eq("created_by", staff.id),
    supabase
      .from("cash_shifts")
      .select("id, department, opened_at")
      .eq("staff_id", staff.id)
      .eq("status", "open")
      .maybeSingle(),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="My Profile, Account & Security">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 w-full">
          <KpiCard label="Bills Created" value={billsRes.count ?? 0} icon={ReceiptText} tone="teal" />
          <KpiCard
            label="Counter Shift"
            value={shiftRes.data ? "Open" : "Closed"}
            hint={shiftRes.data ? shiftRes.data.department.toUpperCase() : "No active shift"}
            icon={Clock}
            tone={shiftRes.data ? "teal" : "default"}
          />
          <KpiCard label="Active Notices" value={notices.length} icon={Bell} tone={notices.length > 0 ? "orange" : "default"} />
          <KpiCard label="Account Status" value={staff.is_active ? "Active" : "Paused"} icon={ShieldCheck} tone="teal" />
        </div>

        <AccountClient staff={staff} />
      </div>
    </AppShell>
  );
}
