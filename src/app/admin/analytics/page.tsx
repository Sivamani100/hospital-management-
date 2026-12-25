import { format, subDays } from "date-fns";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminAnalyticsClient,
  type DoctorRevenueRow,
  type PnLPoint,
  type TopItemRow,
} from "@/components/admin/admin-analytics-client";
import type { HospitalExpense } from "@/types/hospital";
import { getISTDateStr, getISTStartOfDayIso, toISTDateStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { days } = await searchParams;
  const rangeDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const todayStr = getISTDateStr();
  const todayBase = new Date(`${todayStr}T12:00:00+05:30`);
  const startDate = subDays(todayBase, rangeDays - 1);
  const startIso = getISTStartOfDayIso(rangeDays - 1);
  const startDateStr = getISTDateStr(startDate);

  const [billsRes, billItemsRes, paymentsRes, visitsRes, expensesRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_type, grand_total, refunded_amount, payment_status, created_at")
      .gte("created_at", startIso)
      .limit(1000),
    supabase
      .from("bill_items")
      .select("item_type, code, description, quantity, line_total, created_at")
      .gte("created_at", startIso)
      .limit(2000),
    supabase
      .from("bill_payments")
      .select("amount, payment_method, is_refund, paid_at")
      .gte("paid_at", startIso)
      .limit(1500),
    supabase
      .from("visits")
      .select("doctors(name, consultation_fee), created_at")
      .gte("created_at", startIso)
      .limit(1000),
    supabase
      .from("hospital_expenses")
      .select("*")
      .gte("expense_date", startDateStr)
      .order("expense_date", { ascending: false })
      .limit(500),
  ]);

  const bills = (billsRes.data ?? []).filter((b) => b.payment_status !== "void");
  const expenses = (expensesRes.data ?? []) as HospitalExpense[];
  const paidBills = bills.filter((b) => b.payment_status === "paid");

  const op = paidBills.filter((b) => b.bill_type === "op").reduce((s, b) => s + Number(b.grand_total), 0);
  const lab = paidBills.filter((b) => b.bill_type === "lab").reduce((s, b) => s + Number(b.grand_total), 0);
  const pharmacy = paidBills.filter((b) => b.bill_type === "pharmacy").reduce((s, b) => s + Number(b.grand_total), 0);
  const refunds = bills.reduce((s, b) => s + Number(b.refunded_amount ?? 0), 0);
  const totalExpenses = expenses.reduce((s, x) => s + Number(x.amount), 0);
  const revenue = op + lab + pharmacy;

  const paymentSplit = { cash: 0, upi: 0, card: 0, insurance: 0 };
  for (const p of paymentsRes.data ?? []) {
    const val = p.is_refund ? -Number(p.amount) : Number(p.amount);
    if (p.payment_method === "cash") paymentSplit.cash += val;
    else if (p.payment_method === "upi") paymentSplit.upi += val;
    else if (p.payment_method === "card") paymentSplit.card += val;
    else if (p.payment_method === "insurance") paymentSplit.insurance += val;
  }

  // Daily series (show daily for 7/30d, bucket by week-ish or daily for 90d)
  const pnlSeries: PnLPoint[] = [];
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = subDays(todayBase, i);
    const key = getISTDateStr(d);
    const dayRev = paidBills
      .filter((b) => toISTDateStr(b.created_at) === key)
      .reduce((s, b) => s + Number(b.grand_total), 0);
    const dayExp = expenses
      .filter((x) => x.expense_date === key)
      .reduce((s, x) => s + Number(x.amount), 0);
    pnlSeries.push({ date: format(d, "dd MMM"), revenue: dayRev, expenses: dayExp });
  }

  // Doctor-wise revenue
  const docMap = new Map<string, DoctorRevenueRow>();
  for (const v of (visitsRes.data ?? []) as unknown as { doctors: { name: string; consultation_fee: number } | null }[]) {
    if (!v.doctors) continue;
    const prev = docMap.get(v.doctors.name) ?? { doctorName: v.doctors.name, visits: 0, revenue: 0 };
    prev.visits += 1;
    prev.revenue += Number(v.doctors.consultation_fee);
    docMap.set(v.doctors.name, prev);
  }
  const doctorRevenue = Array.from(docMap.values()).sort((a, b) => b.revenue - a.revenue);

  // Top Lab Tests & Top Medicines
  const labMap = new Map<string, TopItemRow>();
  const medMap = new Map<string, TopItemRow>();
  for (const it of billItemsRes.data ?? []) {
    if (it.item_type === "lab_test") {
      const prev = labMap.get(it.description) ?? { name: it.description, code: it.code ?? "", qty: 0, revenue: 0 };
      prev.qty += Number(it.quantity);
      prev.revenue += Number(it.line_total);
      labMap.set(it.description, prev);
    } else if (it.item_type === "medicine") {
      const prev = medMap.get(it.description) ?? { name: it.description, code: it.code ?? "", qty: 0, revenue: 0 };
      prev.qty += Number(it.quantity);
      prev.revenue += Number(it.line_total);
      medMap.set(it.description, prev);
    }
  }
  const topLabTests = Array.from(labMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  const topMedicines = Array.from(medMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Analytics, Expenses & P&L">
      <AdminAnalyticsClient
        rangeDays={rangeDays}
        totals={{
          revenue,
          refunds,
          expenses: totalExpenses,
          op,
          lab,
          pharmacy,
          netProfit: revenue - refunds - totalExpenses,
        }}
        pnlSeries={pnlSeries}
        doctorRevenue={doctorRevenue}
        topLabTests={topLabTests}
        topMedicines={topMedicines}
        paymentSplit={paymentSplit}
        expenses={expenses}
      />
    </AppShell>
  );
}
