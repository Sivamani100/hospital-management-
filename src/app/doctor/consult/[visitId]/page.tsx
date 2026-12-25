import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { DoctorConsultClient } from "@/components/doctor/doctor-consult-client";
import type {
  DischargeSummary,
  Doctor,
  IpAdmission,
  LabOrderItem,
  LabReport,
  LabTest,
  Patient,
  PatientAllergy,
  PatientVitals,
  PrescriptionItem,
  PrescriptionWithItems,
  Visit,
} from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function DoctorConsultPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const supabase = await createClient();

  const { data: visitRaw } = await supabase
    .from("visits")
    .select("*, patients(*), doctors(*)")
    .eq("id", visitId)
    .maybeSingle();

  if (!visitRaw) notFound();

  const visit = visitRaw as unknown as Visit & {
    patients: Patient;
    doctors: Doctor;
  };

  if (staff.role === "doctor" && staff.doctor_id && visit.doctor_id !== staff.doctor_id) {
    notFound();
  }

  const patientId = visit.patient_id;

  const [
    vitalsRes,
    allergiesRes,
    rxRes,
    labOrdersRes,
    reportsRes,
    labTestsRes,
    pastVisitsRes,
    salesRes,
    ipRes,
    followupsRes,
  ] = await Promise.all([
    supabase
      .from("patient_vitals")
      .select("*")
      .eq("patient_id", patientId)
      .order("recorded_at", { ascending: false })
      .limit(20),
    supabase
      .from("patient_allergies")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false }),
    supabase
      .from("prescriptions")
      .select("*, doctors(id, name, qualifications, specialization, registration_no), prescription_items(*)")
      .eq("patient_id", patientId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("lab_orders")
      .select("id, order_number, visit_id, status, payment_status, clinical_notes, created_at, lab_order_items(*)")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("lab_reports")
      .select("*")
      .eq("patient_id", patientId)
      .order("report_date", { ascending: false })
      .limit(40),
    supabase
      .from("lab_tests")
      .select("*")
      .eq("is_active", true)
      .order("short_code", { ascending: true }),
    supabase
      .from("visits")
      .select("id, visit_number, visit_date, status, token_no, chief_complaint, doctor_id, created_at, doctors(name, specialization)")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("pharmacy_sales")
      .select("id, sale_number, visit_id, prescribing_doctor, created_at, pharmacy_sale_items(id, medicine_id, medicine_name_snapshot, form_snapshot, strength_snapshot, quantity, line_total)")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("ip_admissions")
      .select("*, doctors(name), discharge_summaries(*)")
      .eq("patient_id", patientId)
      .order("admitted_at", { ascending: false })
      .limit(20),
    supabase
      .from("patient_followups")
      .select("id, due_date, reason, status, created_at")
      .eq("patient_id", patientId)
      .order("due_date", { ascending: false })
      .limit(20),
  ]);

  const allRx = ((rxRes.data ?? []) as unknown as PrescriptionWithItems[]).map((rx) => ({
    ...rx,
    prescription_items: ([...(rx.prescription_items ?? [])] as PrescriptionItem[]).sort(
      (a, b) => a.sort_order - b.sort_order
    ),
  }));

  const currentRx = allRx.find((r) => r.visit_id === visit.id) ?? null;
  const pastRx = allRx.filter((r) => r.visit_id !== visit.id);

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title={`Consult · #${visit.patients.ref_no} ${visit.patients.name}`}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/doctor">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Queue
          </Link>
        </Button>
      }
    >
      <DoctorConsultClient
        doctorId={staff.doctor_id ?? visit.doctor_id}
        visit={visit}
        currentRx={currentRx}
        pastRx={pastRx}
        vitals={(vitalsRes.data ?? []) as PatientVitals[]}
        allergies={(allergiesRes.data ?? []) as PatientAllergy[]}
        labOrders={
          (labOrdersRes.data ?? []) as unknown as {
            id: string;
            order_number: string;
            visit_id: string | null;
            status: string;
            payment_status: string;
            clinical_notes: string | null;
            created_at: string;
            lab_order_items: LabOrderItem[];
          }[]
        }
        labReports={(reportsRes.data ?? []) as LabReport[]}
        labCatalog={(labTestsRes.data ?? []) as LabTest[]}
        pastVisits={
          (pastVisitsRes.data ?? []) as unknown as {
            id: string;
            visit_number: string;
            visit_date: string;
            status: string;
            token_no: number | null;
            chief_complaint: string | null;
            doctor_id: string;
            created_at: string;
            doctors: { name: string; specialization: string } | null;
          }[]
        }
        pharmacySales={
          (salesRes.data ?? []) as unknown as {
            id: string;
            sale_number: string;
            visit_id: string | null;
            prescribing_doctor: string | null;
            created_at: string;
            pharmacy_sale_items: {
              id: string;
              medicine_id: string | null;
              medicine_name_snapshot: string;
              form_snapshot: string;
              strength_snapshot: string;
              quantity: number;
              line_total: number;
            }[];
          }[]
        }
        ipAdmissions={
          (ipRes.data ?? []) as unknown as (IpAdmission & {
            doctors: { name: string } | null;
            discharge_summaries: DischargeSummary | DischargeSummary[] | null;
          })[]
        }
        followups={
          (followupsRes.data ?? []) as {
            id: string;
            due_date: string;
            reason: string | null;
            status: string;
            created_at: string;
          }[]
        }
      />
    </AppShell>
  );
}
