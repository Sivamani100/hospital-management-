import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { AdminImportsClient } from "@/components/admin/admin-imports-client";

export const dynamic = "force-dynamic";

export default async function AdminImportsPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [patients, bills, labTests, medicines, doctors] = await Promise.all([
    supabase.from("patients").select("id", { count: "exact", head: true }),
    supabase.from("bills").select("id", { count: "exact", head: true }),
    supabase.from("lab_tests").select("id", { count: "exact", head: true }),
    supabase.from("medicines").select("id", { count: "exact", head: true }),
    supabase.from("doctors").select("id", { count: "exact", head: true }),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Import & Export Center">
      <AdminImportsClient
        exportCounts={{
          patients: patients.count ?? 0,
          bills: bills.count ?? 0,
          labTests: labTests.count ?? 0,
          medicines: medicines.count ?? 0,
          doctors: doctors.count ?? 0,
        }}
      />
    </AppShell>
  );
}
