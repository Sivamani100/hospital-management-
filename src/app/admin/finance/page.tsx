import { subDays } from "date-fns";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminFinanceClient,
  type DeptTaxRow,
  type DoctorPayoutRow,
  type GstSlabRow,
} from "@/components/admin/admin-finance-client";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { days } = await searchParams;
  const rangeDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  const { staff, notices } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const startDate = subDays(new Date(), rangeDays - 1);
  startDate.setHours(0, 0, 0, 0);
  const startIso = startDate.toISOString();

  const [billsRes, itemsRes, doctorsRes, visitsRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_type, subtotal, tax_total, discount, grand_total, refunded_amount, payment_status, created_at")
      .gte("created_at", startIso)
      .neq("payment_status", "void")
      .limit(2000),
    supabase
      .from("bill_items")
      .select("bill_id, gst_percent, line_total, tax_amount, bills!inner(payment_status, created_at)")
      .gte("bills.created_at", startIso)
      .eq("bills.payment_status", "paid")
      .limit(5000),
    supabase
      .from("doctors")
      .select("id, name, specialization, consultation_fee, sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("visits")
      .select("doctor_id, created_at")
      .gte("created_at", startIso)
      .limit(2000),
  ]);

  // GST Slab aggregation (include standard slabs so table always shows full register)
  const slabMap = new Map<number, GstSlabRow>();
  for (const pct of [0, 5, 12, 18, 28]) {
    slabMap.set(pct, {
      gstPercent: pct,
      itemCount: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      totalTax: 0,
      grossTotal: 0,
    });
  }
  for (const it of itemsRes.data ?? []) {
    const pct = Number(it.gst_percent ?? 0);
    const gross = Number(it.line_total ?? 0);
    const tax = Number(it.tax_amount ?? 0);
    const taxable = gross - tax;
    const prev = slabMap.get(pct) ?? {
      gstPercent: pct,
      itemCount: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      totalTax: 0,
      grossTotal: 0,
    };
    prev.itemCount += 1;
    prev.taxableValue += taxable;
    prev.totalTax += tax;
    prev.cgst += tax / 2;
    prev.sgst += tax / 2;
    prev.grossTotal += gross;
    slabMap.set(pct, prev);
  }
  const gstSlabs = Array.from(slabMap.values()).sort((a, b) => a.gstPercent - b.gstPercent);

  // Department reconciliation
  const deptMap = new Map<string, DeptTaxRow>();
  for (const t of ["op", "lab", "pharmacy"]) {
    deptMap.set(t, { billType: t, billCount: 0, subtotal: 0, taxTotal: 0, discount: 0, refunds: 0, netCollected: 0 });
  }
  for (const b of billsRes.data ?? []) {
    const prev = deptMap.get(b.bill_type) ?? {
      billType: b.bill_type,
      billCount: 0,
      subtotal: 0,
      taxTotal: 0,
      discount: 0,
      refunds: 0,
      netCollected: 0,
    };
    if (b.payment_status === "paid") {
      prev.billCount += 1;
      prev.subtotal += Number(b.subtotal ?? 0);
      prev.taxTotal += Number(b.tax_total ?? 0);
      prev.discount += Number(b.discount ?? 0);
      prev.netCollected += Number(b.grand_total ?? 0) - Number(b.refunded_amount ?? 0);
    }
    prev.refunds += Number(b.refunded_amount ?? 0);
    deptMap.set(b.bill_type, prev);
  }
  const deptSummary = Array.from(deptMap.values());

  // Doctor payouts
  const visitCounts = new Map<string, number>();
  for (const v of visitsRes.data ?? []) {
    visitCounts.set(v.doctor_id, (visitCounts.get(v.doctor_id) ?? 0) + 1);
  }
  const doctorPayouts: DoctorPayoutRow[] = (doctorsRes.data ?? []).map((d) => {
    const visits = visitCounts.get(d.id) ?? 0;
    const fee = Number(d.consultation_fee ?? 0);
    return {
      doctorId: d.id,
      doctorName: d.name,
      specialization: d.specialization,
      unitFee: fee,
      visits,
      grossRevenue: visits * fee,
    };
  });

  return (
    <AppShell staff={staff} notices={notices} title="GST & Doctor Payouts">
      <AdminFinanceClient
        rangeDays={rangeDays}
        gstSlabs={gstSlabs}
        deptSummary={deptSummary}
        doctorPayouts={doctorPayouts}
      />
    </AppShell>
  );
}
