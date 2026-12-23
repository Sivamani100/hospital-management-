import { format, subDays } from "date-fns";
import Link from "next/link";
import { Settings } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  AdminOverviewClient,
  type AdminBillRow,
  type DailySeriesPoint,
} from "@/components/admin/admin-overview-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { staff, notices } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sevenDaysAgo = subDays(today, 6);

  const [
    billsRes,
    patientsCountRes,
    pendingLabRes,
    medsRes,
    activeIpRes,
  ] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, bill_type, grand_total, payment_method, payment_status, created_at, patients(ref_no, name)")
      .gte("created_at", sevenDaysAgo.toISOString())
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("patients").select("id", { count: "exact", head: true }),
    supabase
      .from("lab_orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["sent", "in_progress"]),
    supabase
      .from("medicines")
      .select("id, name, form, stock_qty, reorder_level")
      .eq("is_active", true),
    supabase
      .from("ip_admissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "admitted"),
  ]);

  const bills = (billsRes.data ?? []) as unknown as AdminBillRow[];
  const todayIso = today.toISOString();
  const todayBills = bills.filter(
    (b) => b.created_at >= todayIso && b.payment_status !== "void"
  );
  const todayPaid = todayBills.filter((b) => b.payment_status === "paid");

  const opTotal = todayPaid
    .filter((b) => b.bill_type === "op")
    .reduce((s, b) => s + Number(b.grand_total), 0);
  const labTotal = todayPaid
    .filter((b) => b.bill_type === "lab")
    .reduce((s, b) => s + Number(b.grand_total), 0);
  const pharmacyTotal = todayPaid
    .filter((b) => b.bill_type === "pharmacy")
    .reduce((s, b) => s + Number(b.grand_total), 0);

  const paymentSplit = {
    cash: todayPaid
      .filter((b) => b.payment_method === "cash")
      .reduce((s, b) => s + Number(b.grand_total), 0),
    upi: todayPaid
      .filter((b) => b.payment_method === "upi")
      .reduce((s, b) => s + Number(b.grand_total), 0),
    card: todayPaid
      .filter((b) => b.payment_method === "card")
      .reduce((s, b) => s + Number(b.grand_total), 0),
    pending: todayBills
      .filter((b) => b.payment_status === "pending")
      .reduce((s, b) => s + Number(b.grand_total), 0),
  };

  // Build 7-day stacked series
  const dailySeries: DailySeriesPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = subDays(today, i);
    const key = format(d, "yyyy-MM-dd");
    const dayBills = bills.filter(
      (b) =>
        b.payment_status === "paid" &&
        b.created_at.slice(0, 10) === key
    );
    dailySeries.push({
      day: format(d, "dd MMM"),
      op: dayBills.filter((b) => b.bill_type === "op").reduce((s, b) => s + Number(b.grand_total), 0),
      lab: dayBills.filter((b) => b.bill_type === "lab").reduce((s, b) => s + Number(b.grand_total), 0),
      pharmacy: dayBills.filter((b) => b.bill_type === "pharmacy").reduce((s, b) => s + Number(b.grand_total), 0),
    });
  }

  const allMeds = medsRes.data ?? [];
  const lowStockMeds = allMeds.filter((m) => m.stock_qty <= m.reorder_level);

  return (
    <AppShell
      staff={staff}
      notices={notices}
      title="Administration Overview"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/manage">
            <Settings className="h-3.5 w-3.5" />
            Manage Catalog
          </Link>
        </Button>
      }
    >
      <AdminOverviewClient
        kpis={{
          todayTotal: opTotal + labTotal + pharmacyTotal,
          opTotal,
          labTotal,
          pharmacyTotal,
          totalPatients: patientsCountRes.count ?? 0,
          pendingLabOrders: pendingLabRes.count ?? 0,
          lowStockCount: lowStockMeds.length,
          activeIpCount: activeIpRes.count ?? 0,
        }}
        paymentSplit={paymentSplit}
        dailySeries={dailySeries}
        recentBills={bills.slice(0, 20)}
        lowStockMeds={lowStockMeds}
      />
    </AppShell>
  );
}
