import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { ShiftClient } from "@/components/shift-client";
import type { CashShift } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function ShiftPage() {
  const { staff, notices, navCounts } = await requireStaff(["op_staff", "lab_tech", "pharmacist"]);
  const supabase = await createClient();

  const { data: shiftsRaw } = await supabase
    .from("cash_shifts")
    .select("*, staff_profiles(full_name)")
    .order("opened_at", { ascending: false })
    .limit(30);

  const shifts = (shiftsRaw ?? []) as unknown as (CashShift & {
    staff_profiles?: { full_name: string } | null;
  })[];

  const openShift = shifts.find((s) => s.staff_id === staff.id && s.status === "open") ?? null;

  const liveTotals = { cash: 0, upi: 0, card: 0 };
  if (openShift) {
    const { data: pays } = await supabase
      .from("bill_payments")
      .select("amount, payment_method, is_refund")
      .eq("collected_by", staff.id)
      .gte("paid_at", openShift.opened_at);
    for (const p of pays ?? []) {
      const amt = p.is_refund ? -Number(p.amount) : Number(p.amount);
      if (p.payment_method === "cash") liveTotals.cash += amt;
      else if (p.payment_method === "upi") liveTotals.upi += amt;
      else if (p.payment_method === "card") liveTotals.card += amt;
    }
  }

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Counter Shift & Handover">
      <ShiftClient
        role={staff.role}
        openShift={openShift}
        recentShifts={shifts}
        liveTotals={liveTotals}
      />
    </AppShell>
  );
}
