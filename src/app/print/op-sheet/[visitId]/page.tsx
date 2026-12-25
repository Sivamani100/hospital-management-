import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintOpSheetClient } from "@/components/print-op-sheet-client";
import type { Doctor, Patient, PatientVitals, PrescriptionItem, PrescriptionWithItems, Visit } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintOpSheetPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  const { staff, settings } = await requireStaff(["op_staff", "admin", "doctor"]);
  const supabase = await createClient();

  const [{ data }, { data: vitalsData }, { data: rxData }] = await Promise.all([
    supabase.from("visits").select("*, patients(*), doctors(*)").eq("id", visitId).maybeSingle(),
    supabase
      .from("patient_vitals")
      .select("*")
      .eq("visit_id", visitId)
      .order("recorded_at", { ascending: false })
      .limit(1),
    supabase
      .from("prescriptions")
      .select("*, prescription_items(*)")
      .eq("visit_id", visitId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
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
      : staff.role === "doctor"
        ? `/doctor/consult/${visit.id}`
        : `/op/patient/${visit.patients.ref_no}`;

  const rawRx = rxData as unknown as PrescriptionWithItems | null;
  const prescription = rawRx
    ? {
        ...rawRx,
        prescription_items: ([...(rawRx.prescription_items ?? [])] as PrescriptionItem[]).sort(
          (a, b) => a.sort_order - b.sort_order
        ),
      }
    : null;

  return (
    <PrintOpSheetClient
      visit={visit}
      settings={settings}
      latestVitals={(vitalsData?.[0] as PatientVitals | undefined) ?? null}
      activeAllergies={(algData ?? []) as { allergen: string; severity: string }[]}
      prescription={prescription}
      backHref={backHref}
    />
  );
}
