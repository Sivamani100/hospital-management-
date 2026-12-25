import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import {
  DoctorPatientsClient,
  type DoctorPatientSummary,
} from "@/components/doctor/doctor-patients-client";
import { Users } from "lucide-react";
import type { Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function DoctorPatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const { staff, notices, navCounts } = await requireStaff(["doctor", "admin"]);
  const doctorId = staff.doctor_id;

  if (!doctorId) {
    return (
      <AppShell navCounts={navCounts} staff={staff} notices={notices} title="My Patients">
        <EmptyState
          icon={Users}
          title="Doctor profile not linked"
          description="Ask the Hospital Administrator to link your Doctor profile."
        />
      </AppShell>
    );
  }

  const supabase = await createClient();
  const [visitsRes, ipRes, allergiesRes] = await Promise.all([
    supabase
      .from("visits")
      .select("id, visit_number, visit_date, status, token_no, chief_complaint, patient_id, patients(*)")
      .eq("doctor_id", doctorId)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("ip_admissions")
      .select("id, patient_id, ward_room, bed_no, status")
      .eq("doctor_id", doctorId)
      .eq("status", "admitted"),
    supabase
      .from("patient_allergies")
      .select("patient_id, allergen, severity")
      .eq("is_active", true),
  ]);

  const byPatient = new Map<string, DoctorPatientSummary>();
  for (const v of (visitsRes.data ?? []) as unknown as {
    id: string;
    visit_number: string;
    visit_date: string;
    status: string;
    token_no: number | null;
    chief_complaint: string | null;
    patient_id: string;
    patients: Patient | null;
  }[]) {
    if (!v.patients) continue;
    const existing = byPatient.get(v.patient_id);
    if (!existing) {
      byPatient.set(v.patient_id, {
        patient: v.patients,
        latestVisitId: v.id,
        latestVisitNumber: v.visit_number,
        latestVisitDate: v.visit_date,
        latestVisitStatus: v.status,
        latestTokenNo: v.token_no,
        latestComplaint: v.chief_complaint,
        totalVisits: 1,
        rxCount: 0,
        pharmacyCount: 0,
        labReportCount: 0,
        latestRxNumber: null,
        latestDiagnosis: null,
        latestMedsSummary: null,
        followUpDate: null,
        admittedBed: null,
        allergies: [],
      });
    } else {
      existing.totalVisits += 1;
    }
  }

  const patientIds = Array.from(byPatient.keys());
  if (patientIds.length > 0) {
    const [allVisitsRes, rxRes, salesRes, reportsRes] = await Promise.all([
      supabase
        .from("visits")
        .select("id, patient_id")
        .in("patient_id", patientIds)
        .limit(1000),
      supabase
        .from("prescriptions")
        .select("id, patient_id, rx_number, diagnosis, follow_up_date, created_at, prescription_items(medicine_name)")
        .in("patient_id", patientIds)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("pharmacy_sales")
        .select("id, patient_id, created_at, pharmacy_sale_items(medicine_name_snapshot)")
        .in("patient_id", patientIds)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("lab_reports")
        .select("id, patient_id")
        .in("patient_id", patientIds)
        .limit(500),
    ]);

    const totalVisitCounts = new Map<string, number>();
    for (const av of (allVisitsRes.data ?? []) as { id: string; patient_id: string }[]) {
      totalVisitCounts.set(av.patient_id, (totalVisitCounts.get(av.patient_id) ?? 0) + 1);
    }
    for (const [pid, cnt] of totalVisitCounts.entries()) {
      const rec = byPatient.get(pid);
      if (rec) rec.totalVisits = cnt;
    }

    for (const rx of (rxRes.data ?? []) as unknown as {
      patient_id: string;
      rx_number: string;
      diagnosis: string | null;
      follow_up_date: string | null;
      prescription_items: { medicine_name: string }[];
    }[]) {
      const rec = byPatient.get(rx.patient_id);
      if (!rec) continue;
      rec.rxCount += 1;
      if (!rec.latestRxNumber) {
        rec.latestRxNumber = rx.rx_number;
        rec.latestDiagnosis = rx.diagnosis;
        rec.followUpDate = rx.follow_up_date;
        if (rx.prescription_items?.length > 0) {
          rec.latestMedsSummary = rx.prescription_items
            .slice(0, 3)
            .map((m) => m.medicine_name)
            .join(", ");
        }
      }
    }

    for (const ps of (salesRes.data ?? []) as unknown as {
      patient_id: string;
      pharmacy_sale_items: { medicine_name_snapshot: string }[];
    }[]) {
      const rec = byPatient.get(ps.patient_id);
      if (!rec) continue;
      rec.pharmacyCount += 1;
      if (!rec.latestMedsSummary && ps.pharmacy_sale_items?.length > 0) {
        rec.latestMedsSummary = ps.pharmacy_sale_items
          .slice(0, 3)
          .map((m) => m.medicine_name_snapshot)
          .join(", ");
      }
    }

    for (const rep of (reportsRes.data ?? []) as { id: string; patient_id: string }[]) {
      const rec = byPatient.get(rep.patient_id);
      if (rec) rec.labReportCount += 1;
    }
  }

  for (const adm of (ipRes.data ?? []) as unknown as {
    patient_id: string;
    ward_room: string;
    bed_no: string;
  }[]) {
    const rec = byPatient.get(adm.patient_id);
    if (rec) rec.admittedBed = `${adm.ward_room} · ${adm.bed_no}`;
  }

  for (const alg of (allergiesRes.data ?? []) as unknown as {
    patient_id: string;
    allergen: string;
  }[]) {
    const rec = byPatient.get(alg.patient_id);
    if (rec) rec.allergies.push(alg.allergen);
  }

  return (
    <AppShell navCounts={navCounts} staff={staff} notices={notices} title="My Patients">
      <DoctorPatientsClient
        patients={Array.from(byPatient.values())}
        initialQuery={sp.q ?? ""}
      />
    </AppShell>
  );
}
