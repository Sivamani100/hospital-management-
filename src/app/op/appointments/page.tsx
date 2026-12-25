import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import {
  AppointmentsClient,
  type AppointmentRow,
} from "@/components/op/appointments-client";
import type { Doctor } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string; book?: string }>;
}) {
  const { doctorId, book } = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const supabase = await createClient();

  const [apptsRes, docsRes] = await Promise.all([
    supabase
      .from("appointments")
      .select("*, patients(id, ref_no, name, phone), doctors(id, name, consultation_fee)")
      .order("scheduled_date", { ascending: true })
      .order("scheduled_time", { ascending: true })
      .limit(100),
    supabase.from("doctors").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
  ]);

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Appointments & Follow-ups">
      <AppointmentsClient
        appointments={(apptsRes.data ?? []) as unknown as AppointmentRow[]}
        doctors={(docsRes.data ?? []) as Doctor[]}
        initialDoctorId={doctorId}
        autoOpenBook={book === "1"}
      />
    </AppShell>
  );
}
