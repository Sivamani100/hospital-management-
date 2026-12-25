import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintToolbar } from "@/components/print-toolbar";
import { Badge } from "@/components/ui/badge";
import { calcBmi } from "@/lib/constants";
import { formatDate, formatDateTime, formatINRStrict, GENDER_LABELS } from "@/lib/utils";
import type {
  Bill,
  BillItem,
  Doctor,
  IpAdmission,
  LabOrderItem,
  LabReport,
  Patient,
  PatientAllergy,
  PatientVitals,
  PrescriptionWithItems,
  Visit,
} from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintPatientDossierPage({
  params,
}: {
  params: Promise<{ refNo: string }>;
}) {
  const { refNo } = await params;
  const cleanRef = decodeURIComponent(refNo).trim();
  const { staff, settings } = await requireStaff();
  const supabase = await createClient();

  const { data: patientData } = await supabase
    .from("patients")
    .select("*")
    .eq("ref_no", cleanRef)
    .maybeSingle();

  if (!patientData) notFound();
  const p = patientData as Patient;

  const [visitsRes, billsRes, labOrdersRes, reportsRes, salesRes, ipRes, vitalsRes, allergiesRes, rxRes] =
    await Promise.all([
      supabase.from("visits").select("*, doctors(name, specialization, consultation_fee)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("bills").select("*, bill_items(*)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("lab_orders").select("id, order_number, status, payment_status, clinical_notes, created_at, completed_at, lab_order_items(*)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("lab_reports").select("*").eq("patient_id", p.id).order("report_date", { ascending: false }),
      supabase.from("pharmacy_sales").select("id, sale_number, prescribing_doctor, created_at, pharmacy_sale_items(id, medicine_name_snapshot, form_snapshot, strength_snapshot, quantity, line_total)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("ip_admissions").select("*, doctors(name)").eq("patient_id", p.id).order("admitted_at", { ascending: false }),
      supabase.from("patient_vitals").select("*").eq("patient_id", p.id).order("recorded_at", { ascending: false }).limit(20),
      supabase.from("patient_allergies").select("*").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("prescriptions").select("*, doctors(name), prescription_items(*)").eq("patient_id", p.id).is("deleted_at", null).order("created_at", { ascending: false }),
    ]);

  const visits = (visitsRes.data ?? []) as unknown as (Visit & {
    doctors: Pick<Doctor, "name" | "specialization" | "consultation_fee"> | null;
  })[];
  const bills = (billsRes.data ?? []) as unknown as (Bill & { bill_items: BillItem[] })[];
  const labOrders = (labOrdersRes.data ?? []) as unknown as {
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    clinical_notes: string | null;
    created_at: string;
    completed_at: string | null;
    lab_order_items: LabOrderItem[];
  }[];
  const reports = (reportsRes.data ?? []) as LabReport[];
  const sales = (salesRes.data ?? []) as unknown as {
    id: string;
    sale_number: string;
    prescribing_doctor: string | null;
    created_at: string;
    pharmacy_sale_items: {
      id: string;
      medicine_name_snapshot: string;
      form_snapshot: string;
      strength_snapshot: string;
      quantity: number;
      line_total: number;
    }[];
  }[];
  const admissions = (ipRes.data ?? []) as unknown as (IpAdmission & { doctors: { name: string } | null })[];
  const vitals = (vitalsRes.data ?? []) as PatientVitals[];
  const allergies = (allergiesRes.data ?? []) as PatientAllergy[];
  const prescriptions = (rxRes.data ?? []) as unknown as PrescriptionWithItems[];

  const totalPaid = bills
    .filter((b) => b.payment_status === "paid")
    .reduce((s, b) => s + Number(b.grand_total) - Number(b.refunded_amount ?? 0), 0);
  const totalPending = bills
    .filter((b) => b.payment_status === "pending")
    .reduce((s, b) => s + Number(b.grand_total), 0);

  // Unified chronological action timeline
  const timeline: { time: string; category: string; title: string; detail: string }[] = [
    {
      time: p.created_at,
      category: "REGISTRATION",
      title: `Patient Registered (#${p.ref_no})`,
      detail: `${p.name} · ${p.age}y/${p.gender} · Ph ${p.phone}`,
    },
    ...visits.map((v) => ({
      time: v.created_at,
      category: "OP VISIT",
      title: `Consultation ${v.visit_number}${v.token_no != null ? ` (MR No MR-${v.token_no})` : ""}`,
      detail: `${v.doctors?.name ?? "Doctor"} · Status: ${v.status}${v.chief_complaint ? ` · C/O: ${v.chief_complaint}` : ""}`,
    })),
    ...bills.map((b) => ({
      time: b.created_at,
      category: `${b.bill_type.toUpperCase()} BILL`,
      title: `${b.bill_number} — ${formatINRStrict(b.grand_total)} (${b.payment_status.toUpperCase()})`,
      detail: b.bill_items.map((i) => `${i.description} ×${i.quantity}`).join(", "),
    })),
    ...labOrders.map((o) => ({
      time: o.created_at,
      category: "LAB ORDER",
      title: `${o.order_number} (${o.status})`,
      detail: o.lab_order_items.map((i) => `${i.test_code_snapshot}: ${i.test_name_snapshot}`).join(", "),
    })),
    ...reports.map((r) => ({
      time: r.report_date,
      category: "LAB REPORT",
      title: `${r.title}${r.is_critical ? " [CRITICAL]" : ""}`,
      detail: `${r.file_name ? `File: ${r.file_name}` : "Structured Diagnostic Sheet"}${r.clinical_summary ? ` · ${r.clinical_summary}` : r.notes ? ` · ${r.notes}` : ""}`,
    })),
    ...sales.map((s) => ({
      time: s.created_at,
      category: "PHARMACY",
      title: `Dispense ${s.sale_number}`,
      detail: s.pharmacy_sale_items.map((m) => `${m.medicine_name_snapshot} (${m.form_snapshot}) ×${m.quantity}`).join(", "),
    })),
    ...admissions.map((a) => ({
      time: a.admitted_at,
      category: "INPATIENT",
      title: `IP Admission — ${a.ward_room} Bed ${a.bed_no} (${a.status})`,
      detail: `${a.doctors?.name ?? "Doctor"} · ${a.diagnosis || "Observation"}`,
    })),
    ...prescriptions.map((rx) => ({
      time: rx.created_at,
      category: "PRESCRIPTION",
      title: `${rx.rx_number}${rx.diagnosis ? ` — ${rx.diagnosis}` : ""}`,
      detail:
        rx.prescription_items
          ?.map((m) => `${m.medicine_name} (${m.dose_regimen} × ${m.duration_days}d)`)
          .join(", ") || rx.advice || "Clinical notes saved",
    })),
  ].sort((a, b) => (a.time < b.time ? 1 : -1));

  const backHref =
    staff.role === "admin"
      ? `/admin/patients/${p.ref_no}`
      : staff.role === "pharmacist"
        ? `/pharmacy?ref=${p.ref_no}`
        : staff.role === "lab_tech"
          ? "/lab"
          : `/op/patient/${p.ref_no}`;

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <PrintToolbar title={`Patient Case Dossier — #${p.ref_no} ${p.name}`} backHref={backHref} />

      <div className="mx-auto my-5 max-w-[210mm] px-3 sm:px-4 print:my-0 print:px-0">
        <article className="print-surface flex min-h-[275mm] w-full flex-col justify-between rounded-lg border border-border bg-white p-8 sm:p-[12mm] print:p-0 shadow-sm text-brand-ink">
          <div className="space-y-5">
          {/* Header */}
          <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand-teal pb-4">
            <div className="flex items-center gap-3">
              <img src="/brand/logo-mark.png" alt="Swetha Hospitals" className="h-12 w-auto object-contain" />
              <div>
                <h1 className="text-lg font-bold text-brand-teal leading-none">
                  <span className="text-brand-orange">SWETHA</span> HOSPITALS
                </h1>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-brand-graphite">
                  Complete Patient Case File &amp; Activity History
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {settings.address_line_1} · {settings.phone}
                </p>
              </div>
            </div>
            <div className="text-right text-xs tabular-nums">
              <p className="font-mono text-base font-bold text-brand-teal">Ref #{p.ref_no}</p>
              <p className="text-[11px] text-muted-foreground">Registered: {formatDate(p.created_at)}</p>
              <p className="text-[11px] text-muted-foreground">Generated: {formatDateTime(new Date().toISOString())}</p>
            </div>
          </header>

          {/* Bio + Financial Summary */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md border border-border bg-[#f7f9f9] p-3.5 text-xs">
            <div>
              <span className="text-[10px] uppercase text-muted-foreground block">Patient</span>
              <strong className="text-sm">{p.name}</strong>
              <span className="block text-[11px] text-muted-foreground">
                {p.age} yrs · {GENDER_LABELS[p.gender] ?? p.gender}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-muted-foreground block">Contact</span>
              <strong className="font-mono tabular-nums">{p.phone}</strong>
              <span className="block text-[11px] text-muted-foreground">{p.address || "—"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-muted-foreground block">Net Paid</span>
              <strong className="text-sm text-brand-teal tabular-nums">{formatINRStrict(totalPaid)}</strong>
              <span className="block text-[11px] text-muted-foreground">{bills.length} total bills</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-muted-foreground block">Pending Due</span>
              <strong className="text-sm text-brand-orange tabular-nums">{formatINRStrict(totalPending)}</strong>
              <span className="block text-[11px] text-muted-foreground">{visits.length} visits · {reports.length} reports</span>
            </div>
          </section>

          {/* Allergies */}
          {allergies.length > 0 && (
            <section className="rounded border border-brand-orange/40 bg-brand-orange-soft px-3.5 py-2 text-xs text-[#9a2e06] print-avoid-break">
              <strong>Recorded Allergies:</strong>{" "}
              {allergies.map((a) => `${a.allergen} (${a.allergy_type}, ${a.severity}${a.reaction ? `: ${a.reaction}` : ""})`).join(" · ")}
            </section>
          )}

          {/* Vitals */}
          {vitals.length > 0 && (
            <section className="space-y-2 print-avoid-break">
              <h2 className="text-xs font-bold uppercase tracking-wider text-brand-teal border-b border-border pb-1">
                Clinical Vitals ({vitals.length})
              </h2>
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="py-1">Recorded</th>
                    <th className="py-1">BP</th>
                    <th className="py-1">Pulse</th>
                    <th className="py-1">Temp</th>
                    <th className="py-1">SpO2</th>
                    <th className="py-1">Wt/Ht/BMI</th>
                    <th className="py-1">Sugar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 tabular-nums">
                  {vitals.map((v) => (
                    <tr key={v.id}>
                      <td className="py-1">{formatDateTime(v.recorded_at)}</td>
                      <td className="py-1 font-mono">{v.bp_systolic ?? "—"}/{v.bp_diastolic ?? "—"}</td>
                      <td className="py-1">{v.pulse ?? "—"}</td>
                      <td className="py-1">{v.temperature ?? "—"} °F</td>
                      <td className="py-1">{v.spo2 ?? "—"}%</td>
                      <td className="py-1">{v.weight_kg ?? "—"}kg / {v.height_cm ?? "—"}cm {calcBmi(v.weight_kg, v.height_cm) ? `(${calcBmi(v.weight_kg, v.height_cm)})` : ""}</td>
                      <td className="py-1">{v.blood_sugar ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Prescriptions */}
          {prescriptions.length > 0 && (
            <section className="space-y-2 print-avoid-break">
              <h2 className="text-xs font-bold uppercase tracking-wider text-brand-teal border-b border-border pb-1">
                Doctor Prescriptions ({prescriptions.length})
              </h2>
              <div className="space-y-2">
                {prescriptions.map((rx) => (
                  <div key={rx.id} className="rounded border border-border px-3 py-2 text-[11px] space-y-1 print-avoid-break">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="font-mono text-brand-teal">
                        {rx.rx_number}
                        {rx.diagnosis ? ` — ${rx.diagnosis}` : ""}
                      </strong>
                      <span className="text-muted-foreground tabular-nums">
                        {formatDateTime(rx.created_at)} · {rx.doctors?.name ?? "Doctor"}
                      </span>
                    </div>
                    {rx.prescription_items?.length > 0 && (
                      <p className="text-brand-ink">
                        {rx.prescription_items
                          .map((m, i) => `${i + 1}. ${m.medicine_name} (${m.dose_regimen}, ${m.duration_days}d, Qty ${m.quantity})`)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Bills & Items */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-teal border-b border-border pb-1">
              Billing &amp; Payment History ({bills.length})
            </h2>
            {bills.length === 0 ? (
              <p className="text-xs text-muted-foreground">No bills recorded.</p>
            ) : (
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="py-1">Bill No</th>
                    <th className="py-1">Dept</th>
                    <th className="py-1">Items</th>
                    <th className="py-1">Status</th>
                    <th className="py-1 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td className="py-1.5 font-mono font-semibold whitespace-nowrap">{b.bill_number}</td>
                      <td className="py-1.5 uppercase">{b.bill_type}</td>
                      <td className="py-1.5">{b.bill_items.map((i) => `${i.description} ×${i.quantity}`).join(", ") || "—"}</td>
                      <td className="py-1.5 capitalize">{b.payment_status} ({b.payment_method})</td>
                      <td className="py-1.5 text-right font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {/* Complete Chronological Activity Log */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-orange border-b border-border pb-1">
              Complete Chronological Action Timeline ({timeline.length} events)
            </h2>
            <div className="divide-y divide-border/60 text-[11px]">
              {timeline.map((ev, i) => (
                <div key={i} className="py-1.5 grid grid-cols-1 sm:grid-cols-[120px_96px_1fr] gap-1.5 sm:gap-2 items-start print-avoid-break">
                  <span className="text-muted-foreground tabular-nums">{formatDateTime(ev.time)}</span>
                  <Badge variant="outline" className="w-fit text-[9px] font-mono bg-white text-brand-teal">
                    {ev.category}
                  </Badge>
                  <div>
                    <p className="font-semibold text-brand-ink">{ev.title}</p>
                    {ev.detail && <p className="text-muted-foreground">{ev.detail}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
          </div>

          <footer className="mt-6 border-t border-border pt-3 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>Swetha Hospitals Electronic Case Record · Printed by {staff.full_name}</span>
            <span>Confidential A4 Medical Record</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
