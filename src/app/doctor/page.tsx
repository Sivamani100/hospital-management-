import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { DoctorQueueClient, type DoctorQueueVisitRow } from "@/components/doctor/doctor-queue-client";
import { Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getISTDateStr, getISTStartOfDayIso } from "@/lib/utils";
import type { Doctor } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function DoctorQueuePage() {
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const supabase = await createClient();
  const todayStr = getISTDateStr();

  const doctorId = staff.doctor_id;

  if (!doctorId) {
    return (
      <AppShell navCounts={navCounts} staff={staff} notices={notices} title="Doctor Consultation Queue">
        <EmptyState
          icon={Stethoscope}
          title="Doctor profile not linked yet"
          description="Ask the Hospital Administrator to link your account to your Doctor profile under Staff & Access."
          action={
            staff.role === "admin" ? (
              <Button asChild size="sm">
                <Link href="/admin/staff">Open Staff &amp; Access</Link>
              </Button>
            ) : undefined
          }
        />
      </AppShell>
    );
  }

  const thirtyDaysAgoIso = getISTStartOfDayIso(30);

  const [doctorRes, visitsRes, rxCountRes, labOrdersRes] = await Promise.all([
    supabase.from("doctors").select("*").eq("id", doctorId).maybeSingle(),
    supabase
      .from("visits")
      .select(
        "*, patients(id, ref_no, name, age, gender, phone), prescriptions(id, rx_number, diagnosis, status, updated_at)"
      )
      .eq("doctor_id", doctorId)
      .order("visit_date", { ascending: false })
      .order("token_no", { ascending: true })
      .limit(120),
    supabase
      .from("prescriptions")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", doctorId)
      .is("deleted_at", null)
      .gte("created_at", thirtyDaysAgoIso),
    supabase
      .from("lab_orders")
      .select("visit_id, status, lab_reports(id, is_critical)")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const labMap = new Map<string, { orderCount: number; reportCount: number; hasCritical: boolean }>();
  for (const lo of (labOrdersRes.data ?? []) as unknown as {
    visit_id: string | null;
    status: string;
    lab_reports: { id: string; is_critical: boolean }[];
  }[]) {
    if (!lo.visit_id) continue;
    const prev = labMap.get(lo.visit_id) ?? { orderCount: 0, reportCount: 0, hasCritical: false };
    prev.orderCount += 1;
    prev.reportCount += lo.lab_reports?.length ?? 0;
    if (lo.lab_reports?.some((r) => r.is_critical)) prev.hasCritical = true;
    labMap.set(lo.visit_id, prev);
  }

  const enrichedVisits: DoctorQueueVisitRow[] = ((visitsRes.data ?? []) as unknown as Omit<
    DoctorQueueVisitRow,
    "labSummary"
  >[]).map((v) => ({
    ...v,
    labSummary: labMap.get(v.id) ?? { orderCount: 0, reportCount: 0, hasCritical: false },
  }));

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Consultation Queue"
    >
      <DoctorQueueClient
        doctor={(doctorRes.data as Doctor | null) ?? null}
        todayStr={todayStr}
        initialVisits={enrichedVisits}
        rxCount30={rxCountRes.count ?? 0}
      />
    </AppShell>
  );
}
