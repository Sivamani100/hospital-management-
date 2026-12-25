import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintToolbar } from "@/components/print-toolbar";
import { formatDate, formatDateTime, GENDER_LABELS } from "@/lib/utils";
import type { DischargeSummary, Doctor, IpAdmission, Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintDischargePage({
  params,
}: {
  params: Promise<{ admissionId: string }>;
}) {
  const { admissionId } = await params;
  const { staff, settings } = await requireStaff(["admin", "op_staff", "doctor"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("ip_admissions")
    .select("*, patients(*), doctors(*), discharge_summaries(*)")
    .eq("id", admissionId)
    .maybeSingle();

  if (!data) notFound();

  const adm = data as unknown as IpAdmission & {
    patients: Patient;
    doctors: Doctor | null;
    discharge_summaries: DischargeSummary | DischargeSummary[] | null;
  };
  const summary = Array.isArray(adm.discharge_summaries)
    ? adm.discharge_summaries[0]
    : adm.discharge_summaries;

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <PrintToolbar
        title={`Discharge Summary — #${adm.patients.ref_no}`}
        backHref={staff.role === "admin" ? "/admin/ip" : `/op/patient/${adm.patients.ref_no}`}
      />

      <div className="mx-auto my-6 max-w-[210mm] px-4 print:my-0 print:px-0">
        <article className="print-surface mx-auto flex min-h-[275mm] w-full flex-col justify-between rounded-lg border border-border bg-white p-8 sm:p-[12mm] print:p-0 shadow-sm">
          <div>
          <header className="flex items-start justify-between gap-6 border-b-2 border-brand-teal pb-5">
            <div className="flex items-start gap-4">
              <img src="/brand/logo-mark.png" alt="Swetha Hospitals" className="h-12 w-auto object-contain" />
              <div>
                <h1 className="text-xl font-bold text-brand-teal leading-none">
                  <span className="text-brand-orange">SWETHA</span> HOSPITALS
                </h1>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-brand-ink">
                  Discharge Summary
                </p>
                <p className="mt-1.5 text-[11px] text-brand-graphite">
                  {settings.address_line_1} · {settings.phone}
                </p>
              </div>
            </div>
            {adm.doctors && (
              <div className="text-right text-xs">
                <p className="text-sm font-bold text-brand-ink">{adm.doctors.name}</p>
                <p className="text-brand-graphite">{adm.doctors.qualifications}</p>
                {adm.doctors.registration_no && (
                  <p className="font-mono text-[10px] text-brand-teal mt-1">
                    Reg No: {adm.doctors.registration_no}
                  </p>
                )}
              </div>
            )}
          </header>

          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-border bg-[#f7f9f9] px-4 py-3 text-xs">
            <div>
              <p className="text-[10px] uppercase text-muted-foreground">Ref No</p>
              <p className="font-mono font-bold text-brand-ink">{adm.patients.ref_no}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-muted-foreground">Patient</p>
              <p className="font-semibold text-brand-ink">{adm.patients.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {GENDER_LABELS[adm.patients.gender]} · {adm.patients.age} yrs
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-muted-foreground">Ward / Bed</p>
              <p className="font-medium text-brand-ink">{adm.ward_room} ({adm.bed_no})</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-muted-foreground">Stay</p>
              <p className="tabular-nums text-[11px]">In: {formatDateTime(adm.admitted_at)}</p>
              <p className="tabular-nums text-[11px]">
                Out: {adm.discharged_at ? formatDateTime(adm.discharged_at) : "Active"}
              </p>
            </div>
          </section>

          <div className="mt-6 space-y-5 text-sm leading-relaxed">
            {[
              { label: "Chief Complaints", value: summary?.chief_complaints || adm.diagnosis },
              { label: "Final Diagnosis", value: summary?.final_diagnosis || adm.diagnosis },
              { label: "Hospital Course & Treatment", value: summary?.hospital_course },
              { label: "Discharge Medications", value: summary?.discharge_medications },
              { label: "Advice & Diet", value: summary?.advice_and_diet },
            ].map((sec) => (
              <section key={sec.label}>
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-brand-teal border-b border-border pb-1">
                  {sec.label}
                </h2>
                <p className="mt-2 whitespace-pre-wrap text-xs text-brand-ink">
                  {sec.value || "—"}
                </p>
              </section>
            ))}

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border text-xs">
              <p>
                <strong className="text-brand-teal">Condition at Discharge:</strong>{" "}
                {summary?.condition_at_discharge || "Stable"}
              </p>
              <p className="text-right">
                <strong className="text-brand-teal">Follow-up Date:</strong>{" "}
                {summary?.follow_up_date ? formatDate(summary.follow_up_date) : "As advised"}
              </p>
            </div>
          </div>
          </div>

          <footer className="mt-10 flex items-end justify-between text-xs text-muted-foreground">
            <p>{settings.bill_footer}</p>
            <div className="text-right">
              <div className="mb-1 h-8 w-44 border-b border-brand-graphite/50" />
              <p className="font-medium text-brand-ink">Consultant Signature</p>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
