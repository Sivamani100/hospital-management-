import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintToolbar } from "@/components/print-toolbar";
import { formatDate, GENDER_LABELS } from "@/lib/utils";
import type { Doctor, Patient, Visit } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintOpSheetPage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = await params;
  const { staff, settings } = await requireStaff(["op_staff", "admin"]);
  const supabase = await createClient();

  const [{ data }, { data: vitalsData }, { data: algData }] = await Promise.all([
    supabase.from("visits").select("*, patients(*), doctors(*)").eq("id", visitId).maybeSingle(),
    supabase.from("patient_vitals").select("*").eq("visit_id", visitId).order("recorded_at", { ascending: false }).limit(1),
    supabase.from("visits").select("patient_id").eq("id", visitId).maybeSingle().then(async ({ data: v }) => {
      if (!v) return { data: [] };
      return supabase.from("patient_allergies").select("allergen, severity").eq("patient_id", v.patient_id).eq("is_active", true);
    }),
  ]);

  if (!data) notFound();

  const latestVitals = vitalsData?.[0] ?? null;
  const activeAllergies = (algData ?? []) as { allergen: string; severity: string }[];

  const visit = data as unknown as Visit & {
    patients: Patient;
    doctors: Doctor;
  };

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <PrintToolbar
        title={`OP Sheet — #${visit.patients.ref_no} ${visit.patients.name}`}
        backHref={staff.role === "admin" ? `/admin/patients/${visit.patients.ref_no}` : `/op/patient/${visit.patients.ref_no}`}
      />

      <div className="mx-auto my-6 max-w-[210mm] px-4 print:my-0 print:px-0">
        <article className="print-surface mx-auto flex min-h-[297mm] w-full flex-col justify-between rounded-lg border border-border bg-white p-10 shadow-sm print:min-h-[280mm] print:p-[12mm]">
          <div>
            {/* EXACT VIDEO-SKETCHED LETTERHEAD */}
            <header className="flex items-start justify-between gap-6 border-b-2 border-brand-teal pb-5">
              <div className="flex items-start gap-4">
                <img
                  src="/brand/logo-mark.png"
                  alt="Swetha Hospitals"
                  className="h-14 w-auto shrink-0 object-contain"
                />
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-brand-teal leading-none">
                    <span className="text-brand-orange">SWETHA</span> HOSPITALS
                  </h1>
                  <p className="mt-1 text-[10px] font-semibold tracking-[0.12em] uppercase text-brand-ink">
                    {settings.tagline}
                  </p>
                  <div className="mt-2 space-y-0.5 text-[11px] text-brand-graphite leading-snug">
                    <p>{settings.address_line_1}</p>
                    <p>{settings.address_line_2}</p>
                    <p>{settings.address_line_3}</p>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-lg font-bold text-brand-ink leading-tight">
                  {visit.doctors.name}
                </p>
                <p className="mt-1 text-xs font-medium text-brand-graphite">
                  {visit.doctors.qualifications}
                </p>
                <p className="text-xs text-brand-graphite">
                  {visit.doctors.specialization}
                </p>
                {visit.doctors.registration_no && (
                  <p className="mt-2 inline-block rounded border border-brand-teal/40 bg-brand-teal-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand-teal">
                    Reg. No: {visit.doctors.registration_no}
                  </p>
                )}
              </div>
            </header>

            {/* PATIENT DETAILS STRIP (Ref No | Name | Ph.No | M/F | Age | Date) */}
            <section className="grid grid-cols-6 gap-3 border-b border-border bg-[#f7f9f9] px-4 py-3 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  Ref No
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-brand-ink tabular-nums">
                  {visit.patients.ref_no}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  Patient Name
                </p>
                <p className="mt-0.5 text-sm font-semibold text-brand-ink">
                  {visit.patients.name}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  Ph. No
                </p>
                <p className="mt-0.5 font-medium text-brand-ink tabular-nums">
                  {visit.patients.phone}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  M / F · Age
                </p>
                <p className="mt-0.5 font-medium text-brand-ink tabular-nums">
                  {GENDER_LABELS[visit.patients.gender] ?? visit.patients.gender} · {visit.patients.age} yrs
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  Date{visit.token_no != null ? " · Token" : ""}
                </p>
                <p className="mt-0.5 font-medium text-brand-ink tabular-nums">
                  {formatDate(visit.visit_date)}
                  {visit.token_no != null ? ` · T-${visit.token_no}` : ""}
                </p>
              </div>
            </section>

            {activeAllergies.length > 0 && (
              <div className="mt-2 rounded border border-destructive/40 bg-[#fdf0eb] px-3 py-1.5 text-[11px] font-semibold text-[#9a2e06]">
                Allergies: {activeAllergies.map((a) => `${a.allergen} (${a.severity})`).join(", ")}
              </div>
            )}

            {/* Optional Chief Complaint */}
            {visit.chief_complaint && (
              <div className="mt-3 text-xs text-brand-graphite">
                <span className="font-semibold text-brand-ink">C/O:</span>{" "}
                {visit.chief_complaint}
              </div>
            )}

            {/* Prescription Body */}
            <div className="mt-6 grid grid-cols-[155px_1fr] gap-6 min-h-[175mm]">
              {/* Left Vitals & Lab Advice column */}
              <div className="border-r border-dashed border-border pr-4 space-y-6 text-xs text-brand-graphite">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-teal mb-2">
                    Vitals
                  </p>
                  <div className="space-y-3 text-[11px]">
                    <p>BP: {latestVitals?.bp_systolic ? `${latestVitals.bp_systolic}/${latestVitals.bp_diastolic ?? ""}` : "__________"} mmHg</p>
                    <p>Pulse: {latestVitals?.pulse ?? "________"} /min</p>
                    <p>Temp: {latestVitals?.temperature ?? "________"} °F</p>
                    <p>SpO2: {latestVitals?.spo2 ?? "________"} %</p>
                    <p>Weight: {latestVitals?.weight_kg ?? "______"} kg</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-border">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-teal mb-2">
                    Lab / Investigations
                  </p>
                  <div className="space-y-5 pt-2">
                    <div className="border-b border-dotted border-muted-foreground/40" />
                    <div className="border-b border-dotted border-muted-foreground/40" />
                    <div className="border-b border-dotted border-muted-foreground/40" />
                    <div className="border-b border-dotted border-muted-foreground/40" />
                  </div>
                </div>
              </div>

              {/* Right Rx Area */}
              <div className="flex flex-col">
                <span className="text-3xl font-serif font-bold italic text-brand-teal leading-none select-none">
                  ℞
                </span>
                <div className="flex-1 mt-6" />
              </div>
            </div>
          </div>

          {/* Bottom Letterhead Footer */}
          <footer className="mt-6 flex items-end justify-between border-t border-border pt-4 text-[11px] text-muted-foreground">
            <div>
              <p className="font-medium text-brand-ink">
                Bring Ref No <span className="font-mono">#{visit.patients.ref_no}</span> for Lab, Pharmacy &amp; Follow-up visits.
              </p>
              <p className="mt-0.5">{settings.hospital_name} · {settings.phone}</p>
            </div>
            <div className="text-right">
              <div className="mb-1 h-8 w-44 border-b border-brand-graphite/40" />
              <p className="font-medium text-brand-ink">Doctor&apos;s Signature</p>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
