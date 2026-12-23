import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  PharmacyClient,
  type RecentPharmacyBill,
} from "@/components/pharmacy/pharmacy-client";

export const dynamic = "force-dynamic";

export default async function PharmacyPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  const { staff, notices } = await requireStaff(["pharmacist", "admin"]);
  const supabase = await createClient();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [billsRes, medsRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, grand_total, payment_status, payment_method, created_at, patients(ref_no, name)")
      .eq("bill_type", "pharmacy")
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("medicines")
      .select("stock_qty, reorder_level")
      .eq("is_active", true),
  ]);

  const recentBills = (billsRes.data ?? []) as unknown as RecentPharmacyBill[];
  const meds = medsRes.data ?? [];
  const lowStockCount = meds.filter((m) => m.stock_qty <= m.reorder_level).length;
  const todayRevenue = recentBills
    .filter(
      (b) =>
        b.payment_status === "paid" &&
        b.created_at >= todayStart.toISOString()
    )
    .reduce((s, b) => s + Number(b.grand_total ?? 0), 0);

  return (
    <AppShell staff={staff} notices={notices} title="Pharmacy Counter">
      <PharmacyClient
        recentBills={recentBills}
        lowStockCount={lowStockCount}
        todayRevenue={todayRevenue}
        initialRefNo={ref}
      />
    </AppShell>
  );
}
