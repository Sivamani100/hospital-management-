import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  OpDashboardClient,
  type OpVisitRow,
  type ReadyReportRow,
} from "@/components/op/op-dashboard-client";
import { getISTDateStr, getISTStartOfDayIso } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OpPage() {
  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const supabase = await createClient();

  const todayIso = getISTStartOfDayIso(0);
  const todayStr = getISTDateStr();

  const [
    visitsRes,
    todayVisitsCountRes,
    reportsRes,
    todayBillsRes,
    pendingBillsRes,
    reportsCountRes,
  ] = await Promise.all([
    supabase
      .from("visits")
      .select("id, visit_number, status, created_at, patients(ref_no, name, gender, age, phone), doctors(name, consultation_fee)")
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("visits")
      .select("id", { count: "exact", head: true })
      .eq("visit_date", todayStr),
    supabase
      .from("lab_reports")
      .select("id, title, report_date, file_name, patients(ref_no, name, phone)")
      .order("report_date", { ascending: false })
      .limit(8),
    supabase
      .from("bills")
      .select("grand_total, refunded_amount, bill_type, payment_status")
      .in("bill_type", ["op", "lab"])
      .gte("created_at", todayIso),
    supabase
      .from("bills")
      .select("id", { count: "exact", head: true })
      .in("bill_type", ["op", "lab"])
      .eq("payment_status", "pending"),
    supabase
      .from("lab_reports")
      .select("id", { count: "exact", head: true }),
  ]);

  const recentVisits = (visitsRes.data ?? []) as unknown as OpVisitRow[];
  const readyReports = (reportsRes.data ?? []) as unknown as ReadyReportRow[];
  const todayBills = todayBillsRes.data ?? [];
  const todayRevenue = todayBills
    .filter((b) => b.payment_status === "paid")
    .reduce((sum, b) => sum + Number(b.grand_total ?? 0) - Number(b.refunded_amount ?? 0), 0);

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="OP Reception"
      actions={
        <Button asChild size="sm">
          <Link href="/op/new">
            <UserPlus className="h-3.5 w-3.5" />
            New Patient
          </Link>
        </Button>
      }
    >
      <OpDashboardClient
        initialStats={{
          todayVisits: todayVisitsCountRes.count ?? 0,
          pendingBills: pendingBillsRes.count ?? 0,
          reportsReady: reportsCountRes.count ?? 0,
          todayRevenue: Math.max(0, todayRevenue),
        }}
        recentVisits={recentVisits}
        initialReadyReports={readyReports}
      />
    </AppShell>
  );
}
