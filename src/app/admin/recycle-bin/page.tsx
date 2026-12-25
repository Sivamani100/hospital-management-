import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { RecycleBinClient } from "@/components/admin/recycle-bin-client";

export const dynamic = "force-dynamic";

export default async function AdminRecycleBinPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [billsRes, docsRes, testsRes, medsRes] = await Promise.all([
    supabase.from("bills").select("id, bill_number, bill_type, grand_total, void_reason, voided_at").eq("payment_status", "void").order("voided_at", { ascending: false }).limit(50),
    supabase.from("doctors").select("id, name, registration_no").eq("is_active", false),
    supabase.from("lab_tests").select("id, short_code, full_name").eq("is_active", false),
    supabase.from("medicines").select("id, name, form").eq("is_active", false),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Recycle Bin & Voided Records">
      <RecycleBinClient
        voidedBills={billsRes.data ?? []}
        inactiveDoctors={docsRes.data ?? []}
        inactiveTests={testsRes.data ?? []}
        inactiveMeds={medsRes.data ?? []}
      />
    </AppShell>
  );
}
