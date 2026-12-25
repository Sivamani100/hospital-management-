import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { DoctorSchedulesClient } from "@/components/doctor/doctor-schedules-client";
import { CalendarClock } from "lucide-react";
import { getISTDateStr, getISTDayOfWeek } from "@/lib/utils";
import type { Doctor, DoctorSchedule } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function DoctorSchedulesPage() {
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const doctorId = staff.doctor_id;

  if (!doctorId) {
    return (
      <AppShell navCounts={navCounts} staff={staff} notices={notices} title="My Schedule & Leave">
        <EmptyState
          icon={CalendarClock}
          title="Doctor profile not linked"
          description="Ask the Hospital Administrator to link your Doctor profile."
        />
      </AppShell>
    );
  }

  const supabase = await createClient();
  const todayStr = getISTDateStr();
  const todayDow = getISTDayOfWeek();

  const [docRes, schedRes, leavesRes] = await Promise.all([
    supabase.from("doctors").select("*").eq("id", doctorId).maybeSingle(),
    supabase
      .from("doctor_schedules")
      .select("*")
      .eq("doctor_id", doctorId)
      .order("day_of_week", { ascending: true }),
    supabase
      .from("doctor_leaves")
      .select("*")
      .eq("doctor_id", doctorId)
      .order("leave_date", { ascending: false })
      .limit(30),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="My Schedule & Leave">
      <DoctorSchedulesClient
        doctor={(docRes.data as Doctor | null) ?? null}
        schedules={(schedRes.data ?? []) as DoctorSchedule[]}
        leaves={(leavesRes.data ?? []) as { id: string; leave_date: string; reason: string; created_at: string }[]}
        todayDow={todayDow}
        todayStr={todayStr}
      />
    </AppShell>
  );
}
