import Link from "next/link";
import { Stethoscope } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  AdminSchedulesClient,
  type ScheduleRow,
} from "@/components/admin/admin-schedules-client";
import { getISTDateStr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminSchedulesPage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string }>;
}) {
  const { doctorId = "all" } = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();
  const todayStr = getISTDateStr();

  const [schedRes, docsRes, visitsRes] = await Promise.all([
    supabase
      .from("doctor_schedules")
      .select("*, doctors(id, name, specialization)")
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true }),
    supabase
      .from("doctors")
      .select("id, name, specialization")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("visits")
      .select("doctor_id")
      .eq("visit_date", todayStr),
  ]);

  const todayCounts: Record<string, number> = {};
  for (const v of visitsRes.data ?? []) {
    todayCounts[v.doctor_id] = (todayCounts[v.doctor_id] ?? 0) + 1;
  }

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Doctor Schedules & Duty Roster"
      actions={
        <Button asChild size="sm" variant="outline">
          <Link href="/admin/manage">
            <Stethoscope className="h-3.5 w-3.5" />
            Manage Doctors
          </Link>
        </Button>
      }
    >
      <AdminSchedulesClient
        schedules={(schedRes.data ?? []) as unknown as ScheduleRow[]}
        doctors={docsRes.data ?? []}
        initialDoctorFilter={doctorId}
        todayCounts={todayCounts}
      />
    </AppShell>
  );
}
