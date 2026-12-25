import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { LabReportsClient, type LabReportArchiveRow } from "@/components/lab/lab-reports-client";

export const dynamic = "force-dynamic";

export default async function LabReportsPage() {
  const { staff, notices, navCounts } = await requireStaff(["lab_tech"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("lab_reports")
    .select("id, lab_order_id, title, file_name, mime_type, is_critical, report_date, patients(ref_no, name, phone)")
    .order("report_date", { ascending: false })
    .limit(120);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Uploaded Reports Register">
      <LabReportsClient reports={(data ?? []) as unknown as LabReportArchiveRow[]} />
    </AppShell>
  );
}
