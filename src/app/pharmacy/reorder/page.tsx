import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { PharmacyReorderClient } from "@/components/pharmacy/pharmacy-reorder-client";
import type { Medicine, Supplier } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PharmacyReorderPage() {
  const { staff, notices, navCounts } = await requireStaff(["pharmacist"]);
  const supabase = await createClient();

  const [medsRes, supRes] = await Promise.all([
    supabase.from("medicines").select("*").eq("is_active", true).order("stock_qty", { ascending: true }),
    supabase.from("suppliers").select("*").eq("is_active", true).order("name", { ascending: true }),
  ]);

  const lowStockMeds = ((medsRes.data ?? []) as Medicine[]).filter((m) => m.stock_qty <= m.reorder_level);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Reorder & Purchase Order Sheet">
      <PharmacyReorderClient
        lowStockMeds={lowStockMeds}
        suppliers={(supRes.data ?? []) as Supplier[]}
      />
    </AppShell>
  );
}
