import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AdminStaffClient,
  type AuditRow,
} from "@/components/admin/admin-staff-client";
import type { Doctor, Notice, StaffProfile } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const [staffRes, doctorsRes, noticeRes, auditRes] = await Promise.all([
    supabase.from("staff_profiles").select("*").order("role", { ascending: true }),
    supabase.from("doctors").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
    supabase.from("notices").select("*").order("created_at", { ascending: false }).limit(50),
    supabase
      .from("audit_logs")
      .select("*, staff_profiles(full_name, role)")
      .order("created_at", { ascending: false })
      .limit(150),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Staff, Notices & Audit Logs">
      <AdminStaffClient
        currentAdminId={staff.id}
        staffList={(staffRes.data ?? []) as StaffProfile[]}
        doctors={(doctorsRes.data ?? []) as Doctor[]}
        notices={(noticeRes.data ?? []) as Notice[]}
        auditLogs={(auditRes.data ?? []) as unknown as AuditRow[]}
      />
    </AppShell>
  );
}
