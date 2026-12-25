import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import {
  DoctorIpClient,
  type DoctorIpAdmissionRow,
} from "@/components/doctor/doctor-ip-client";
import { BedDouble } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DoctorIpPage() {
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const doctorId = staff.doctor_id;

  if (!doctorId) {
    return (
      <AppShell navCounts={navCounts} staff={staff} notices={notices} title="IP Rounds & Discharge">
        <EmptyState
          icon={BedDouble}
          title="Doctor profile not linked"
          description="Ask the Hospital Administrator to link your Doctor profile."
        />
      </AppShell>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("ip_admissions")
    .select("*, patients(id, ref_no, name, age, gender, phone), discharge_summaries(*)")
    .eq("doctor_id", doctorId)
    .order("admitted_at", { ascending: false })
    .limit(100);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="IP Rounds & Discharge">
      <DoctorIpClient
        doctorId={doctorId}
        admissions={(data ?? []) as unknown as DoctorIpAdmissionRow[]}
      />
    </AppShell>
  );
}
