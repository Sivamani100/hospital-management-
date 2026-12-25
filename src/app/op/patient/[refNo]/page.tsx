import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  PatientProfileClient,
  type LabPackageWithTests,
  type PatientBillRow,
  type PatientLabOrderRow,
  type PatientPharmacySaleRow,
  type PatientReportWithUrl,
  type PatientVisitRow,
} from "@/components/op/patient-profile-client";
import type {
  Bed,
  Doctor,
  IpAdmission,
  LabReport,
  Patient,
  PatientAllergy,
  PatientVitals,
  Ward,
} from "@/types/hospital";

export type WardWithBedsOp = Ward & { beds: Bed[] };

export const dynamic = "force-dynamic";

export default async function PatientProfilePage({
  params,
}: {
  params: Promise<{ refNo: string }>;
}) {
  const { refNo } = await params;
  const cleanRef = decodeURIComponent(refNo).trim();
  const { staff, settings, notices, navCounts } = await requireStaff(["op_staff"]);
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("*")
    .eq("ref_no", cleanRef)
    .maybeSingle();

  if (!patient) notFound();

  const [
    doctorsRes,
    visitsRes,
    billsRes,
    labOrdersRes,
    labPackagesRes,
    reportsRes,
    salesRes,
    ipRes,
    vitalsRes,
    allergiesRes,
    wardsRes,
  ] = await Promise.all([
    supabase.from("doctors").select("*").eq("is_active", true).order("sort_order", { ascending: true }),
    supabase.from("visits").select("*, doctors(*)").eq("patient_id", patient.id).order("created_at", { ascending: false }),
    supabase.from("bills").select("*, bill_items(*)").eq("patient_id", patient.id).order("created_at", { ascending: false }),
    supabase.from("lab_orders").select("id, order_number, bill_id, status, payment_status, clinical_notes, sent_at, created_at, lab_order_items(*)").eq("patient_id", patient.id).order("created_at", { ascending: false }),
    supabase.from("lab_packages").select("*, lab_package_items(lab_tests(*))").eq("is_active", true).order("code", { ascending: true }),
    supabase.from("lab_reports").select("*").eq("patient_id", patient.id).order("report_date", { ascending: false }),
    supabase.from("pharmacy_sales").select("id, sale_number, bill_id, prescribing_doctor, created_at, pharmacy_sale_items(id, medicine_name_snapshot, form_snapshot, strength_snapshot, quantity, unit_price_snapshot, line_total)").eq("patient_id", patient.id).order("created_at", { ascending: false }),
    supabase.from("ip_admissions").select("*, doctors(name)").eq("patient_id", patient.id).order("admitted_at", { ascending: false }),
    supabase.from("patient_vitals").select("*").eq("patient_id", patient.id).order("recorded_at", { ascending: false }).limit(20),
    supabase.from("patient_allergies").select("*").eq("patient_id", patient.id).order("created_at", { ascending: false }),
    supabase.from("wards").select("*, beds(*)").order("name", { ascending: true }),
  ]);

  const rawReports = (reportsRes.data ?? []) as LabReport[];
  const signedMap = new Map<string, string>();
  const paths = rawReports
    .map((r) => r.file_path)
    .filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("lab-reports")
      .createSignedUrls(paths, 3600);
    for (const item of signedList ?? []) {
      if (item.path && item.signedUrl) {
        signedMap.set(item.path, item.signedUrl);
      }
    }
  }
  const reportsWithUrls: PatientReportWithUrl[] = rawReports.map((r) => ({
    ...r,
    signed_url: r.file_path ? signedMap.get(r.file_path) ?? null : null,
  }));

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title={`Patient #${patient.ref_no}`}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/op">
            <ArrowLeft className="h-3.5 w-3.5" />
            OP Desk
          </Link>
        </Button>
      }
    >
      <PatientProfileClient
        patient={patient as Patient}
        settings={settings}
        doctors={(doctorsRes.data ?? []) as Doctor[]}
        visits={(visitsRes.data ?? []) as unknown as PatientVisitRow[]}
        bills={(billsRes.data ?? []) as unknown as PatientBillRow[]}
        labOrders={(labOrdersRes.data ?? []) as unknown as PatientLabOrderRow[]}
        labPackages={(labPackagesRes.data ?? []) as unknown as LabPackageWithTests[]}
        reports={reportsWithUrls}
        pharmacySales={(salesRes.data ?? []) as unknown as PatientPharmacySaleRow[]}
        ipAdmissions={(ipRes.data ?? []) as unknown as (IpAdmission & { doctors: Pick<Doctor, "name"> | null })[]}
        vitals={(vitalsRes.data ?? []) as PatientVitals[]}
        allergies={(allergiesRes.data ?? []) as PatientAllergy[]}
        wards={(wardsRes.data ?? []) as unknown as WardWithBedsOp[]}
      />
    </AppShell>
  );
}
