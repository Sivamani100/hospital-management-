import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintOpSheetClient } from "@/components/print-op-sheet-client";
import type { Doctor, Patient, PatientVitals, Visit } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintOpSheetPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  const { staff, settings } = await requireStaff(["op_staff", "admin"]);
  const supabase = await createClient();

  const [{ data }, { data: vitalsData }] = await Promise.all([
    supabase.from("visits").select("*, patients(*), doctors(*)").eq("id", visitId).maybeSingle(),
    supabase
      .from("patient_vitals")
      .select("*")
      .eq("visit_id", visitId)
      .order("recorded_at", { ascending: false })
      .limit(1),
  ]);

  if (!data) notFound();

  const visit = data as unknown as Visit & {
    patients: Patient;
    doctors: Doctor;
  };

  const { data: algData } = await supabase
    .from("patient_allergies")
    .select("allergen, severity")
    .eq("patient_id", visit.patient_id)
    .eq("is_active", true);

  const backHref =
    staff.role === "admin"
      ? `/admin/patients/${visit.patients.ref_no}`
      : `/op/patient/${visit.patients.ref_no}`;

  return (
    <PrintOpSheetClient
      visit={visit}
      settings={settings}
      latestVitals={(vitalsData?.[0] as PatientVitals | undefined) ?? null}
      activeAllergies={(algData ?? []) as { allergen: string; severity: string }[]}
      backHref={backHref}
    />
  );
}
