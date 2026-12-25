import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminPatientsBillsClient,
  type LedgerBillRow,
} from "@/components/admin/admin-patients-bills-client";
import type { Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminPatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [billsRes, patientsRes] = await Promise.all([
    supabase
      .from("bills")
      .select("id, bill_number, bill_type, grand_total, refunded_amount, payment_method, payment_status, created_at, patients(ref_no, name, phone)")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("patients")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Patients & Bills Ledger">
      <AdminPatientsBillsClient
        bills={(billsRes.data ?? []) as unknown as LedgerBillRow[]}
        patients={(patientsRes.data ?? []) as Patient[]}
        initialQuery={q}
      />
    </AppShell>
  );
}
