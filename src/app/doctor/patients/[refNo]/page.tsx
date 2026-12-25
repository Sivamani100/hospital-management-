import * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  DoctorPatientChartClient,
  type DoctorChartFollowupRow,
  type DoctorChartIpRow,
  type DoctorChartLabOrderRow,
  type DoctorChartPharmacySaleRow,
  type DoctorChartPrescriptionRow,
  type DoctorChartReportRow,
  type DoctorChartVisitRow,
} from "@/components/doctor/doctor-patient-chart-client";
import type {
  LabReport,
  Patient,
  PatientAllergy,
  PatientVitals,
} from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function DoctorPatientHistoryPage({
  params,
}: {
  params: Promise<{ refNo: string }>;
}) {
  const { refNo } = await params;
  const cleanRef = decodeURIComponent(refNo).trim();
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("*")
    .eq("ref_no", cleanRef)
    .maybeSingle();

  if (!patient) notFound();

  const [
    visitsRes,
    rxRes,
    labOrdersRes,
    reportsRes,
    pharmacySalesRes,
    vitalsRes,
    allergiesRes,
    ipRes,
    followupsRes,
  ] = await Promise.all([
    supabase
      .from("visits")
      .select("*, doctors(id, name, specialization)")
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("prescriptions")
      .select(
        "*, doctors(id, name, qualifications, specialization, registration_no), prescription_items(*)"
      )
      .eq("patient_id", patient.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("lab_orders")
      .select(
        "id, order_number, visit_id, status, payment_status, clinical_notes, sent_at, created_at, lab_order_items(*)"
      )
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("lab_reports")
      .select("*")
      .eq("patient_id", patient.id)
      .order("report_date", { ascending: false })
      .limit(100),
    supabase
      .from("pharmacy_sales")
      .select(
        "id, sale_number, visit_id, bill_id, prescribing_doctor, created_at, pharmacy_sale_items(id, medicine_id, medicine_name_snapshot, form_snapshot, strength_snapshot, quantity, unit_price_snapshot, line_total)"
      )
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("patient_vitals")
      .select("*")
      .eq("patient_id", patient.id)
      .order("recorded_at", { ascending: false })
      .limit(40),
    supabase
      .from("patient_allergies")
      .select("*")
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("ip_admissions")
      .select("*, doctors(name), discharge_summaries(*)")
      .eq("patient_id", patient.id)
      .order("admitted_at", { ascending: false })
      .limit(30),
    supabase
      .from("patient_followups")
      .select("id, doctor_id, due_date, reason, status, notes, created_at")
      .eq("patient_id", patient.id)
      .order("due_date", { ascending: false })
      .limit(40),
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

  const reportsWithUrls: DoctorChartReportRow[] = rawReports.map((r) => ({
    ...r,
    signed_url: r.file_path ? signedMap.get(r.file_path) ?? null : null,
  }));

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title={`${patient.name} · History (#${patient.ref_no})`}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/doctor/patients">
            <ArrowLeft className="h-3.5 w-3.5" />
            My Patients
          </Link>
        </Button>
      }
    >
      <DoctorPatientChartClient
        patient={patient as Patient}
        doctorId={staff.doctor_id ?? null}
        isAdmin={staff.role === "admin"}
        staffId={staff.id}
        visits={(visitsRes.data ?? []) as unknown as DoctorChartVisitRow[]}
        prescriptions={(rxRes.data ?? []) as unknown as DoctorChartPrescriptionRow[]}
        labOrders={(labOrdersRes.data ?? []) as unknown as DoctorChartLabOrderRow[]}
        reports={reportsWithUrls}
        pharmacySales={(pharmacySalesRes.data ?? []) as unknown as DoctorChartPharmacySaleRow[]}
        vitals={(vitalsRes.data ?? []) as PatientVitals[]}
        allergies={(allergiesRes.data ?? []) as PatientAllergy[]}
        ipAdmissions={(ipRes.data ?? []) as unknown as DoctorChartIpRow[]}
        followups={(followupsRes.data ?? []) as unknown as DoctorChartFollowupRow[]}
      />
    </AppShell>
  );
}
