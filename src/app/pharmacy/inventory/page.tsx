import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  PharmacyInventoryClient,
  type MovementRow,
} from "@/components/pharmacy/pharmacy-inventory-client";
import type { Medicine, Supplier } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PharmacyInventoryPage() {
  const { staff, notices, navCounts } = await requireStaff(["pharmacist"]);
  const supabase = await createClient();

  const [medsRes, supRes, movRes] = await Promise.all([
    supabase.from("medicines").select("*").order("name", { ascending: true }),
    supabase.from("suppliers").select("*").eq("is_active", true).order("name", { ascending: true }),
    supabase
      .from("medicine_stock_movements")
      .select("*, medicines(name, form), suppliers(name)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Pharmacy Stock & GRN">
      <PharmacyInventoryClient
        medicines={(medsRes.data ?? []) as Medicine[]}
        suppliers={(supRes.data ?? []) as Supplier[]}
        movements={(movRes.data ?? []) as unknown as MovementRow[]}
      />
    </AppShell>
  );
}
