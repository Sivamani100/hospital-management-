import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { PharmacySalesClient, type PharmacySaleBillRow } from "@/components/pharmacy/pharmacy-sales-client";

export const dynamic = "force-dynamic";

export default async function PharmacySalesPage() {
  const { staff, notices, navCounts } = await requireStaff(["pharmacist"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("bills")
    .select("id, bill_number, grand_total, tax_total, discount, payment_method, payment_status, created_at, patients(ref_no, name)")
    .eq("bill_type", "pharmacy")
    .order("created_at", { ascending: false })
    .limit(150);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Pharmacy Sales History">
      <PharmacySalesClient bills={(data ?? []) as unknown as PharmacySaleBillRow[]} />
    </AppShell>
  );
}
