import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  PharmacyClient,
  type RecentPharmacyBill,
} from "@/components/pharmacy/pharmacy-client";
import { getISTStartOfDayIso } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PharmacyPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["pharmacist"]);
  const supabase = await createClient();

  const todayIso = getISTStartOfDayIso(0);

  const [billsRes, todayPaidRes, medsRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, grand_total, payment_status, payment_method, created_at, patients(ref_no, name)")
      .eq("bill_type", "pharmacy")
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("bills")
      .select("grand_total, refunded_amount")
      .eq("bill_type", "pharmacy")
      .eq("payment_status", "paid")
      .gte("created_at", todayIso),
    supabase
      .from("medicines")
      .select("stock_qty, reorder_level")
      .eq("is_active", true),
  ]);

  const recentBills = (billsRes.data ?? []) as unknown as RecentPharmacyBill[];
  const meds = medsRes.data ?? [];
  const lowStockCount = meds.filter((m) => m.stock_qty <= m.reorder_level).length;
  const todayRevenue = (todayPaidRes.data ?? []).reduce(
    (s, b) => s + Number(b.grand_total ?? 0) - Number(b.refunded_amount ?? 0),
    0
  );

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Pharmacy Counter">
      <PharmacyClient
        recentBills={recentBills}
        lowStockCount={lowStockCount}
        todayRevenue={Math.max(0, todayRevenue)}
        initialRefNo={ref}
      />
    </AppShell>
  );
}
