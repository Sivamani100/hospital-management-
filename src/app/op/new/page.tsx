import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { NewPatientForm } from "@/components/op/new-patient-form";
import type { Doctor } from "@/types/hospital";
import { getISTDateStr, getISTDayOfWeek } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function loadNewPatientContext() {
  const supabase = await createClient();
  const now = new Date();
  const todayDow = getISTDayOfWeek(now);
  const todayStr = getISTDateStr(now);

  const [doctorsRes, previewRes, schedRes, visitsRes] = await Promise.all([
    supabase
      .from("doctors")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase.rpc("get_next_ref_preview"),
    supabase
      .from("doctor_schedules")
      .select("doctor_id, start_time, end_time, max_patients")
      .eq("day_of_week", todayDow)
      .eq("is_active", true),
    supabase.from("visits").select("doctor_id").eq("visit_date", todayStr),
  ]);

  const doctorAvailability: Record<string, { hours: string; booked: number; cap: number }> = {};
  const visitsMap: Record<string, number> = {};
  for (const v of visitsRes.data ?? []) {
    visitsMap[v.doctor_id] = (visitsMap[v.doctor_id] ?? 0) + 1;
  }
  for (const d of (doctorsRes.data ?? []) as Doctor[]) {
    const slot = (schedRes.data ?? []).find((s) => s.doctor_id === d.id);
    if (slot) {
      doctorAvailability[d.id] = {
        hours: `${slot.start_time.slice(0, 5)}–${slot.end_time.slice(0, 5)}`,
        booked: visitsMap[d.id] ?? 0,
        cap: slot.max_patients,
      };
    }
  }

  return {
    doctors: (doctorsRes.data ?? []) as Doctor[],
    nextRefPreview: (previewRes.data as string | null) ?? "000101",
    doctorAvailability,
  };
}

export default async function NewPatientPage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string }>;
}) {
  const { doctorId } = await searchParams;
  const { staff, settings, notices, navCounts } = await requireStaff(["op_staff"]);
  const { doctors, nextRefPreview, doctorAvailability } = await loadNewPatientContext();

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="New Patient Registration"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/op">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to OP
          </Link>
        </Button>
      }
    >
      <NewPatientForm
        doctors={doctors}
        nextRefPreview={nextRefPreview}
        settings={settings}
        initialDoctorId={doctorId}
        doctorAvailability={doctorAvailability}
      />
    </AppShell>
  );
}
