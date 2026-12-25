import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import {
  DoctorPrescriptionsClient,
  type DoctorRxArchiveRow,
} from "@/components/doctor/doctor-prescriptions-client";
import { ClipboardList } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DoctorPrescriptionsPage() {
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const doctorId = staff.doctor_id;

  if (!doctorId) {
    return (
      <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Prescriptions (Rx)">
        <EmptyState
          icon={ClipboardList}
          title="Doctor profile not linked"
          description="Ask the Hospital Administrator to link your Doctor profile."
        />
      </AppShell>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("prescriptions")
    .select(
      "*, patients(id, ref_no, name, age, gender, phone), prescription_items(*), visits(visit_number, visit_date, token_no)"
    )
    .eq("doctor_id", doctorId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Prescriptions (Rx)">
      <DoctorPrescriptionsClient
        prescriptions={(data ?? []) as unknown as DoctorRxArchiveRow[]}
      />
    </AppShell>
  );
}
