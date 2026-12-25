import type { Tables } from "@/types/database";
import type { StaffRole } from "@/lib/utils";

export type HospitalSettings = Tables<"hospital_settings">;
export type StaffProfile = Omit<Tables<"staff_profiles">, "role"> & {
  role: StaffRole;
};
export type Department = Tables<"departments">;
export type Doctor = Tables<"doctors">;
export type DoctorSchedule = Tables<"doctor_schedules">;
export type Patient = Tables<"patients">;
export type PatientVitals = Tables<"patient_vitals">;
export type PatientAllergy = Tables<"patient_allergies">;
export type Visit = Tables<"visits">;
export type Prescription = Tables<"prescriptions">;
export type PrescriptionItem = Tables<"prescription_items">;
export type PrescriptionWithItems = Prescription & {
  prescription_items: PrescriptionItem[];
  doctors?: Pick<Doctor, "id" | "name" | "qualifications" | "specialization" | "registration_no"> | null;
};
export type Bill = Tables<"bills">;
export type BillItem = Tables<"bill_items">;
export type BillPayment = Tables<"bill_payments">;
export type LabTest = Tables<"lab_tests">;
export type LabPackage = Tables<"lab_packages">;
export type LabPackageItem = Tables<"lab_package_items">;
export type LabOrder = Tables<"lab_orders">;
export type LabOrderItem = Tables<"lab_order_items">;
export type LabResultFlag = "normal" | "high" | "low" | "critical";

export interface LabResultEntry {
  parameter: string;
  value: string;
  unit: string;
  reference_range: string;
  flag: LabResultFlag;
}

export type LabReport = Tables<"lab_reports">;

export function parseStructuredLabResults(raw: unknown): LabResultEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item): LabResultEntry | null => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const parameter = String(obj.parameter ?? "").trim();
      const value = String(obj.value ?? "").trim();
      if (!parameter && !value) return null;
      const rawFlag = String(obj.flag ?? "normal").toLowerCase();
      const flag: LabResultFlag =
        rawFlag === "high" || rawFlag === "low" || rawFlag === "critical"
          ? rawFlag
          : "normal";
      return {
        parameter: parameter || "Parameter",
        value,
        unit: String(obj.unit ?? "").trim(),
        reference_range: String(obj.reference_range ?? "").trim(),
        flag,
      };
    })
    .filter((x): x is LabResultEntry => Boolean(x));
}
export type Medicine = Tables<"medicines">;
export type Supplier = Tables<"suppliers">;
export type MedicineStockMovement = Tables<"medicine_stock_movements">;
export type PharmacySale = Tables<"pharmacy_sales">;
export type PharmacySaleItem = Tables<"pharmacy_sale_items">;
export type Ward = Tables<"wards">;
export type Bed = Tables<"beds">;
export type IpAdmission = Tables<"ip_admissions">;
export type DischargeSummary = Tables<"discharge_summaries">;
export type Appointment = Tables<"appointments">;
export type HospitalExpense = Tables<"hospital_expenses">;
export type CashShift = Tables<"cash_shifts">;
export type Notice = Tables<"notices">;
export type AuditLog = Tables<"audit_logs">;

export type LabOrderWithDetails = LabOrder & {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "age" | "gender" | "phone"> | null;
  lab_order_items: LabOrderItem[];
  lab_reports: LabReport[];
  bills: Pick<Bill, "id" | "bill_number" | "grand_total" | "payment_status" | "payment_method"> | null;
};

export type BillWithItems = Bill & {
  patients: Pick<Patient, "id" | "ref_no" | "name" | "age" | "gender" | "phone"> | null;
  bill_items: BillItem[];
  bill_payments?: BillPayment[];
};
