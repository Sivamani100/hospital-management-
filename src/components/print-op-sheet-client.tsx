"use client";

import * as React from "react";
import { FilePlus2, ImagePlus, Paperclip, Trash2 } from "lucide-react";
import { PrintToolbar } from "@/components/print-toolbar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { formatDate, GENDER_LABELS } from "@/lib/utils";
import type {
  Doctor,
  HospitalSettings,
  Patient,
  PatientVitals,
  PrescriptionWithItems,
  Visit,
} from "@/types/hospital";

interface ExtraOpPage {
  id: string;
  kind: "blank_rx" | "notes" | "photo";
  heading: string;
  notes: string;
  imageUrl?: string;
}

export function PrintOpSheetClient({
  visit,
  settings,
  latestVitals,
  activeAllergies,
  prescription = null,
  backHref,
}: {
  visit: Visit & { patients: Patient; doctors: Doctor };
  settings: HospitalSettings;
  latestVitals: PatientVitals | null;
  activeAllergies: { allergen: string; severity: string }[];
  prescription?: PrescriptionWithItems | null;
  backHref: string;
}) {
  const [extraPages, setExtraPages] = React.useState<ExtraOpPage[]>([]);
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const totalPages = 1 + extraPages.length;

  const addBlankRxPage = () => {
    setExtraPages((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${prev.length}`,
        kind: "blank_rx",
        heading: "Continuation Sheet — Prescription / Advice",
        notes: "",
      },
    ]);
  };

  const addNotesPage = () => {
    setExtraPages((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}-${prev.length}`,
        kind: "notes",
        heading: "Clinical Continuation Notes & Follow-up Plan",
        notes: "",
      },
    ]);
  };

  const handleAttachImages = (fileList: FileList | null) => {
    if (!fileList) return;
    Array.from(fileList).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setExtraPages((prev) => [
            ...prev,
            {
              id: `img-${Date.now()}-${prev.length}`,
              kind: "photo",
              heading: `Attached Document — ${file.name}`,
              notes: "",
              imageUrl: reader.result as string,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const updatePage = (id: string, patch: Partial<ExtraOpPage>) => {
    setExtraPages((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePage = (id: string) => {
    setExtraPages((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleAttachImages(e.target.files);
          e.target.value = "";
        }}
      />

      <PrintToolbar
        title={`OP Sheet — #${visit.patients.ref_no} ${visit.patients.name}`}
        backHref={backHref}
        extraActions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={addBlankRxPage}>
              <FilePlus2 className="h-3.5 w-3.5 text-brand-teal" />
              + Blank Rx Page
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={addNotesPage}>
              <Paperclip className="h-3.5 w-3.5 text-brand-orange" />
              + Notes Page
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => photoInputRef.current?.click()}
            >
              <ImagePlus className="h-3.5 w-3.5 text-brand-teal" />
              + Attach Slip Photo
            </Button>
          </div>
        }
      />

      {/* PAGE 1 — STRICTLY SINGLE A4 PAGE (zero page-2 overflow) */}
      <div className="mx-auto my-5 max-w-[210mm] px-3 sm:px-4 print:my-0 print:px-0 space-y-6 print:space-y-0">
        <article className="print-surface print-op-page-1 mx-auto flex min-h-[268mm] w-full flex-col justify-between rounded-lg border border-border bg-white p-7 shadow-sm text-brand-ink">
          <div>
            {/* Compact Video-Sketched Letterhead (Teal + Orange) */}
            <header className="flex items-start justify-between gap-4 border-b-2 border-brand-teal pb-3.5">
              <div className="flex items-start gap-3">
                <img
                  src="/brand/logo-mark.png"
                  alt="Swetha Hospitals"
                  className="h-12 w-auto shrink-0 object-contain"
                />
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-brand-teal leading-none">
                    <span className="text-brand-orange">SWETHA</span> HOSPITALS
                  </h1>
                  <p className="mt-1 text-[9px] font-semibold tracking-[0.12em] uppercase text-brand-ink">
                    {settings.tagline}
                  </p>
                  <div className="mt-1.5 space-y-0.5 text-[10px] text-brand-graphite leading-tight">
                    <p>{settings.address_line_1}</p>
                    <p>{settings.address_line_2} · {settings.address_line_3}</p>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-base font-bold text-brand-ink leading-tight">
                  {visit.doctors.name}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-brand-graphite">
                  {visit.doctors.qualifications}
                </p>
                <p className="text-[11px] text-brand-graphite">
                  {visit.doctors.specialization}
                </p>
                {visit.doctors.registration_no && (
                  <p className="mt-1.5 inline-block rounded border border-brand-orange/40 bg-brand-orange-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-[#b53a07]">
                    Reg. No: {visit.doctors.registration_no}
                  </p>
                )}
              </div>
            </header>

            {/* PATIENT DETAILS STRIP (Ref No | Name | Ph.No | M/F · Age | Date) */}
            <section className="grid grid-cols-6 gap-2.5 border-b border-border bg-[#f7f9f9] px-3 py-2 text-[11px]">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Ref No
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold text-brand-teal tabular-nums">
                  {visit.patients.ref_no}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Patient Name
                </p>
                <p className="mt-0.5 text-xs font-semibold text-brand-ink truncate">
                  {visit.patients.name}
                </p>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Ph. No
                </p>
                <p className="mt-0.5 font-medium text-brand-ink tabular-nums">
                  {visit.patients.phone}
                </p>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  M / F · Age
                </p>
                <p className="mt-0.5 font-medium text-brand-ink tabular-nums">
                  {GENDER_LABELS[visit.patients.gender] ?? visit.patients.gender} · {visit.patients.age} yrs
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Date{visit.token_no != null ? " · MR No" : ""}
                </p>
                <p className="mt-0.5 font-medium text-brand-ink tabular-nums">
                  {formatDate(visit.visit_date)}
                  {visit.token_no != null ? (
                    <span className="ml-1 font-bold text-brand-orange">MR-{visit.token_no}</span>
                  ) : null}
                </p>
              </div>
            </section>

            {activeAllergies.length > 0 && (
              <div className="mt-1.5 rounded border border-brand-orange/40 bg-brand-orange-soft px-3 py-1 text-[10px] font-semibold text-[#9a2e06]">
                Allergies: {activeAllergies.map((a) => `${a.allergen} (${a.severity})`).join(", ")}
              </div>
            )}

            {visit.chief_complaint && (
              <div className="mt-2 text-[11px] text-brand-graphite">
                <span className="font-semibold text-brand-ink">C/O:</span> {visit.chief_complaint}
              </div>
            )}

            {/* Prescription Body calibrated to fit cleanly within 1 A4 page */}
            <div className="mt-4 grid grid-cols-[148px_1fr] gap-5 min-h-[155mm]">
              {/* Left Vitals & Lab Advice column */}
              <div className="border-r border-dashed border-border pr-3.5 space-y-5 text-[11px] text-brand-graphite">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-teal mb-2">
                    Vitals
                  </p>
                  <div className="space-y-2.5">
                    <p>BP: {latestVitals?.bp_systolic ? `${latestVitals.bp_systolic}/${latestVitals.bp_diastolic ?? ""}` : "________"} mmHg</p>
                    <p>Pulse: {latestVitals?.pulse ?? "______"} /min</p>
                    <p>Temp: {latestVitals?.temperature ?? "______"} °F</p>
                    <p>SpO2: {latestVitals?.spo2 ?? "______"} %</p>
                    <p>Weight: {latestVitals?.weight_kg ?? "_____"} kg</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-border">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-orange mb-2">
                    Lab / Investigations
                  </p>
                  {prescription?.lab_advice ? (
                    <p className="whitespace-pre-wrap text-[10px] text-brand-ink leading-relaxed">
                      {prescription.lab_advice}
                    </p>
                  ) : (
                    <div className="space-y-5 pt-1">
                      <div className="border-b border-dotted border-muted-foreground/40" />
                      <div className="border-b border-dotted border-muted-foreground/40" />
                      <div className="border-b border-dotted border-muted-foreground/40" />
                      <div className="border-b border-dotted border-muted-foreground/40" />
                      <div className="border-b border-dotted border-muted-foreground/40" />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Rx Area */}
              <div className="flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-3xl font-serif font-bold italic text-brand-teal leading-none select-none">
                    ℞
                  </span>
                  {prescription?.rx_number && (
                    <span className="rounded border border-brand-teal/30 bg-brand-teal-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-teal">
                      {prescription.rx_number}
                    </span>
                  )}
                </div>

                {prescription ? (
                  <div className="mt-2.5 flex-1 flex flex-col justify-between space-y-3 text-[11px]">
                    <div className="space-y-2.5">
                      {(prescription.diagnosis || prescription.clinical_notes) && (
                        <div className="rounded border border-border bg-[#f7f9f9] px-3 py-2 space-y-1">
                          {prescription.diagnosis && (
                            <p className="text-brand-ink">
                              <strong className="text-brand-teal">Diagnosis:</strong> {prescription.diagnosis}
                            </p>
                          )}
                          {prescription.clinical_notes && (
                            <p className="text-[10px] text-brand-graphite whitespace-pre-wrap">
                              <strong>Clinical Notes:</strong> {prescription.clinical_notes}
                            </p>
                          )}
                        </div>
                      )}

                      {prescription.prescription_items.length > 0 && (
                        <table className="w-full border-collapse text-[10px]">
                          <thead>
                            <tr className="border-b border-brand-teal/40 text-left text-[9px] uppercase tracking-wider text-brand-teal">
                              <th className="py-1 pr-2 font-semibold">#</th>
                              <th className="py-1 pr-2 font-semibold">Medicine</th>
                              <th className="py-1 pr-2 font-semibold">Dose &amp; Timing</th>
                              <th className="py-1 pr-2 text-center font-semibold">Days</th>
                              <th className="py-1 text-right font-semibold">Qty</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/70">
                            {prescription.prescription_items.map((med, i) => (
                              <tr key={med.id}>
                                <td className="py-1.5 pr-2 text-muted-foreground tabular-nums">{i + 1}</td>
                                <td className="py-1.5 pr-2">
                                  <p className="font-semibold text-brand-ink">
                                    {med.dosage_form ? `${med.dosage_form}. ` : ""}
                                    {med.medicine_name} {med.strength}
                                  </p>
                                  {med.instructions && (
                                    <p className="text-[9px] text-brand-graphite">{med.instructions}</p>
                                  )}
                                </td>
                                <td className="py-1.5 pr-2 font-medium text-brand-ink">
                                  {med.dose_regimen} · <span className="text-brand-graphite font-normal">{med.timing}</span>
                                </td>
                                <td className="py-1.5 pr-2 text-center tabular-nums">{med.duration_days}d</td>
                                <td className="py-1.5 text-right font-semibold tabular-nums">{med.quantity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    {(prescription.advice || prescription.follow_up_date) && (
                      <div className="rounded border border-brand-teal/25 bg-[#f7fafa] px-3 py-2 text-[10px] space-y-1">
                        {prescription.advice && (
                          <p className="text-brand-graphite whitespace-pre-wrap">
                            <strong className="text-brand-ink">Advice:</strong> {prescription.advice}
                          </p>
                        )}
                        {prescription.follow_up_date && (
                          <p className="font-semibold text-brand-teal tabular-nums">
                            Follow-Up: {formatDate(prescription.follow_up_date)}
                            {prescription.follow_up_notes ? ` — ${prescription.follow_up_notes}` : ""}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 mt-4" />
                )}
              </div>
            </div>
          </div>

          {/* Bottom Letterhead Footer */}
          <footer className="mt-3 flex items-end justify-between border-t border-brand-teal/40 pt-2.5 text-[10px] text-muted-foreground">
            <div>
              <p className="font-medium text-brand-ink">
                Bring Ref No <span className="font-mono font-bold text-brand-teal">#{visit.patients.ref_no}</span> for Lab, Pharmacy &amp; Follow-up visits.
              </p>
              <p className="mt-0.5">
                {settings.hospital_name} · {settings.phone}
                {totalPages > 1 ? ` · Page 1 of ${totalPages}` : ""}
              </p>
            </div>
            <div className="text-right">
              <div className="mb-1 h-7 w-40 border-b border-brand-graphite/40" />
              <p className="font-medium text-brand-ink">Doctor&apos;s Signature</p>
            </div>
          </footer>
        </article>

        {/* OPTIONAL ATTACHED EXTRA PAGES (Page 2, 3, ...) */}
        {extraPages.map((pg, idx) => (
          <article
            key={pg.id}
            className="print-surface print-op-page-1 print-page-break mx-auto flex min-h-[268mm] w-full flex-col justify-between rounded-lg border border-border bg-white p-7 shadow-sm text-brand-ink"
          >
            <div className="flex flex-col flex-1">
              <header className="flex items-center justify-between gap-4 border-b-2 border-brand-teal pb-2.5">
                <div className="flex items-center gap-2.5">
                  <img src="/brand/logo-mark.png" alt="Swetha Hospitals" className="h-8 w-auto object-contain" />
                  <div>
                    <p className="text-sm font-bold text-brand-teal leading-none">
                      <span className="text-brand-orange">SWETHA</span> HOSPITALS
                    </p>
                    <p className="text-[10px] text-brand-graphite mt-0.5">
                      #{visit.patients.ref_no} · {visit.patients.name} ({visit.patients.age}y/{visit.patients.gender}) · {visit.doctors.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded border border-brand-teal/30 bg-brand-teal-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-teal">
                    Page {idx + 2} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePage(pg.id)}
                    className="no-print rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                    title="Remove attached page"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </header>

              <div className="mt-3 mb-2">
                <Input
                  value={pg.heading}
                  onChange={(e) => updatePage(pg.id, { heading: e.target.value })}
                  className="no-print h-8 text-xs font-semibold"
                />
                <h2 className="hidden print:block text-xs font-bold uppercase tracking-wider text-brand-teal">
                  {pg.heading}
                </h2>
              </div>

              {pg.kind === "photo" && pg.imageUrl ? (
                <div className="flex-1 flex flex-col items-center justify-center rounded border border-border/60 p-2">
                  <img
                    src={pg.imageUrl}
                    alt={pg.heading}
                    className="max-h-[210mm] w-auto max-w-full object-contain"
                  />
                </div>
              ) : pg.kind === "notes" ? (
                <div className="flex-1 flex flex-col pt-1">
                  <Textarea
                    value={pg.notes}
                    onChange={(e) => updatePage(pg.id, { notes: e.target.value })}
                    placeholder="Type continuation prescription, clinical findings, diet instructions, or follow-up notes here before printing/saving PDF..."
                    className="no-print flex-1 min-h-[195mm] text-xs leading-relaxed bg-white text-brand-ink"
                  />
                  <div className="hidden print:block whitespace-pre-wrap text-xs leading-relaxed text-brand-ink">
                    {pg.notes || " "}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col pt-2">
                  <span className="text-2xl font-serif font-bold italic text-brand-teal select-none">
                    ℞ <span className="text-xs font-sans not-italic font-semibold text-muted-foreground">(Continued)</span>
                  </span>
                </div>
              )}
            </div>

            <footer className="mt-3 flex items-end justify-between border-t border-border pt-2.5 text-[10px] text-muted-foreground">
              <span>
                Ref #{visit.patients.ref_no} · {formatDate(visit.visit_date)} · Page {idx + 2} of {totalPages}
              </span>
              <div className="text-right">
                <div className="mb-1 h-7 w-40 border-b border-brand-graphite/40" />
                <p className="font-medium text-brand-ink">Doctor&apos;s Signature</p>
              </div>
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
