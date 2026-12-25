import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminIpClient,
  type AdmissionFullRow,
  type WardWithBeds,
} from "@/components/admin/admin-ip-client";
import type { Doctor } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminIpPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [wardsRes, admRes, docsRes] = await Promise.all([
    supabase.from("wards").select("*, beds(*)").order("daily_rate", { ascending: true }),
    supabase
      .from("ip_admissions")
      .select("*, patients(id, ref_no, name, phone, age, gender), doctors(id, name), discharge_summaries(*)")
      .order("admitted_at", { ascending: false })
      .limit(100),
    supabase.from("doctors").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="IP Wards & Bed Matrix">
      <AdminIpClient
        wards={(wardsRes.data ?? []) as unknown as WardWithBeds[]}
        admissions={(admRes.data ?? []) as unknown as AdmissionFullRow[]}
        doctors={(docsRes.data ?? []) as Doctor[]}
      />
    </AppShell>
  );
}
