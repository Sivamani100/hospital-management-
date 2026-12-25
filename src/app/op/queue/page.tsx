import Link from "next/link";
import { Tv } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { OpQueueClient, type QueueVisitRow } from "@/components/op/op-queue-client";
import { getISTDateStr } from "@/lib/utils";
import type { PatientAllergy, PatientVitals } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function OpQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ doctorId?: string }>;
}) {
  const { doctorId = "all" } = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["op_staff"]);
  const supabase = await createClient();
  const todayStr = getISTDateStr();

  const [visitsRes, docsRes] = await Promise.all([
    supabase
      .from("visits")
      .select(
        "id, visit_number, token_no, status, chief_complaint, created_at, doctor_id, patient_id, patients(ref_no, name, age, gender, phone), doctors(name, specialization)"
      )
      .eq("visit_date", todayStr)
      .order("token_no", { ascending: true }),
    supabase
      .from("doctors")
      .select("id, name, specialization, consultation_fee")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
  ]);

  const rawVisits = (visitsRes.data ?? []) as unknown as QueueVisitRow[];
  const patientIds = Array.from(
    new Set(rawVisits.map((v) => v.patient_id).filter(Boolean))
  );

  const latestVitalsMap: Record<string, PatientVitals> = {};
  const allergiesMap: Record<string, PatientAllergy[]> = {};

  if (patientIds.length > 0) {
    const [vitalsRes, allergiesRes] = await Promise.all([
      supabase
        .from("patient_vitals")
        .select("*")
        .in("patient_id", patientIds)
        .order("recorded_at", { ascending: false })
        .limit(300),
      supabase
        .from("patient_allergies")
        .select("*")
        .in("patient_id", patientIds)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(300),
    ]);

    for (const v of (vitalsRes.data ?? []) as PatientVitals[]) {
      if (!latestVitalsMap[v.patient_id]) {
        latestVitalsMap[v.patient_id] = v;
      }
    }
    for (const a of (allergiesRes.data ?? []) as PatientAllergy[]) {
      if (!allergiesMap[a.patient_id]) allergiesMap[a.patient_id] = [];
      allergiesMap[a.patient_id].push(a);
    }
  }

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title="Today's MR Number Queue"
      actions={
        <Button asChild size="sm" variant="outline">
          <Link href="/display/tokens">
            <Tv className="h-3.5 w-3.5" /> TV Screen
          </Link>
        </Button>
      }
    >
      <OpQueueClient
        visits={rawVisits}
        doctors={docsRes.data ?? []}
        initialDoctorFilter={doctorId}
        latestVitalsByPatient={latestVitalsMap}
        allergiesByPatient={allergiesMap}
      />
    </AppShell>
  );
}
