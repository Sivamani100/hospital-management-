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
        heading: "Continuation Sheet — Prescription",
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
        heading: "Clinical Continuation Notes",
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
              id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: "photo",
              heading: file.name.replace(/\.[^.]+$/, "") || "Attached Report Photo",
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
    <div className="min-h-screen bg-[#eef0f0] print:bg-white">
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
              <FilePlus2 className="h-3.5 w-3.5" />
              + Blank Rx Page
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={addNotesPage}>
              <Paperclip className="h-3.5 w-3.5" />
              + Notes Page
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => photoInputRef.current?.click()}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              + Attach Photo
            </Button>
          </div>
        }
      />

      {/* PAGE 1 — CLEAN CLASSIC HOSPITAL A4 OP & PRESCRIPTION SHEET */}
      <div className="mx-auto my-5 max-w-[210mm] px-3 sm:px-4 print:my-0 print:px-0 space-y-6 print:space-y-0">
        <article className="print-surface print-op-page-1 mx-auto flex min-h-[275mm] w-full flex-col justify-between border border-neutral-300 bg-white p-8 sm:p-[12mm] print:p-0 shadow-sm text-neutral-900">
          <div>
            {/* Clean Classic Hospital Letterhead */}
            <header className="flex items-start justify-between gap-6 border-b-2 border-[#17504f] pb-3.5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/brand/logo-mark.png"
                  alt="Swetha Hospitals"
                  className="h-12 w-auto shrink-0 object-contain"
                />
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-[#17504f] leading-none">
                    <span className="text-[#e24b0e]">SWETHA</span> HOSPITALS
                  </h1>
                  <p className="mt-1 text-[10px] font-medium tracking-wide uppercase text-neutral-600">
                    {settings.tagline}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-600 leading-snug">
                    {settings.address_line_1} · {settings.address_line_2}
                  </p>
                  <p className="text-[11px] text-neutral-600 leading-snug">
                    {settings.address_line_3} · Ph: {settings.phone}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-base font-bold text-neutral-900 leading-tight">
                  {visit.doctors.name}
                </p>
                <p className="mt-0.5 text-xs text-neutral-700">
                  {visit.doctors.qualifications}
                </p>
                <p className="text-xs text-neutral-600">
                  {visit.doctors.specialization}
                </p>
                {visit.doctors.registration_no && (
                  <p className="mt-1 font-mono text-[11px] text-neutral-700">
                    Reg. No: {visit.doctors.registration_no}
                  </p>
                )}
              </div>
            </header>

            {/* Clean Ruled Patient Details Table (Zero SaaS Pill/Card Clutter) */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 border-b border-neutral-300 py-2.5 text-xs">
              <div>
                <span className="text-neutral-500">Ref No: </span>
                <span className="font-mono font-bold text-neutral-900 tabular-nums">
                  #{visit.patients.ref_no}
                </span>
                {visit.token_no != null && (
                  <span className="ml-2 font-mono font-semibold text-neutral-700">
                    (MR-{visit.token_no})
                  </span>
                )}
              </div>
              <div className="sm:col-span-2">
                <span className="text-neutral-500">Patient: </span>
                <span className="font-bold text-neutral-900">{visit.patients.name}</span>
                <span className="ml-2 text-neutral-700">
                  ({visit.patients.age} yrs / {GENDER_LABELS[visit.patients.gender] ?? visit.patients.gender})
                </span>
              </div>
              <div className="sm:text-right tabular-nums">
                <span className="text-neutral-500">Date: </span>
                <span className="font-medium text-neutral-900">{formatDate(visit.visit_date)}</span>
              </div>
              <div>
                <span className="text-neutral-500">Phone: </span>
                <span className="text-neutral-900 tabular-nums">{visit.patients.phone}</span>
              </div>
              {visit.chief_complaint && (
                <div className="sm:col-span-2">
                  <span className="text-neutral-500">C/O: </span>
                  <span className="text-neutral-900">{visit.chief_complaint}</span>
                </div>
              )}
              {prescription?.rx_number && (
                <div className="sm:text-right font-mono text-neutral-700">
                  {prescription.rx_number}
                </div>
              )}
            </section>

            {activeAllergies.length > 0 && (
              <div className="border-b border-neutral-300 py-1.5 text-xs font-semibold text-neutral-900">
                Allergies: {activeAllergies.map((a) => `${a.allergen} (${a.severity})`).join(", ")}
              </div>
            )}

            {/* Main Clinical Split Area */}
            <div className="mt-4 grid grid-cols-[145px_1fr] gap-6 min-h-[162mm]">
              {/* Left Column: Vitals & Advised Lab Tests */}
              <div className="border-r border-neutral-300 pr-4 space-y-6 text-xs text-neutral-800">
                <div>
                  <p className="font-bold uppercase text-[11px] tracking-wide text-neutral-900 border-b border-neutral-300 pb-1 mb-2.5">
                    Vitals
                  </p>
                  <div className="space-y-2.5 tabular-nums">
                    <p>BP: {latestVitals?.bp_systolic ? `${latestVitals.bp_systolic}/${latestVitals.bp_diastolic ?? ""}` : "________"} mmHg</p>
                    <p>Pulse: {latestVitals?.pulse ?? "______"} /min</p>
                    <p>Temp: {latestVitals?.temperature ?? "______"} °F</p>
                    <p>SpO2: {latestVitals?.spo2 ?? "______"} %</p>
                    <p>Weight: {latestVitals?.weight_kg ?? "_____"} kg</p>
                  </div>
                </div>

                <div>
                  <p className="font-bold uppercase text-[11px] tracking-wide text-neutral-900 border-b border-neutral-300 pb-1 mb-2.5">
                    Investigations
                  </p>
                  {prescription?.lab_advice ? (
                    <p className="whitespace-pre-wrap text-[11px] text-neutral-900 leading-relaxed">
                      {prescription.lab_advice}
                    </p>
                  ) : (
                    <div className="space-y-6 pt-2">
                      <div className="border-b border-dotted border-neutral-400" />
                      <div className="border-b border-dotted border-neutral-400" />
                      <div className="border-b border-dotted border-neutral-400" />
                      <div className="border-b border-dotted border-neutral-400" />
                      <div className="border-b border-dotted border-neutral-400" />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Clean Classic ℞ Prescription */}
              <div className="flex flex-col">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-3xl font-serif font-bold italic text-[#17504f] leading-none select-none">
                    ℞
                  </span>
                </div>

                {prescription ? (
                  <div className="flex-1 flex flex-col justify-between space-y-4 text-xs">
                    <div className="space-y-3">
                      {(prescription.diagnosis || prescription.clinical_notes) && (
                        <div className="border-b border-neutral-200 pb-2.5 space-y-1">
                          {prescription.diagnosis && (
                            <p className="text-neutral-900">
                              <span className="font-bold">Diagnosis: </span>
                              {prescription.diagnosis}
                            </p>
                          )}
                          {prescription.clinical_notes && (
                            <p className="text-neutral-700 whitespace-pre-wrap">
                              <span className="font-semibold">Notes: </span>
                              {prescription.clinical_notes}
                            </p>
                          )}
                        </div>
                      )}

                      {prescription.prescription_items.length > 0 && (
                        <table className="w-full border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-neutral-400 text-left text-[11px] font-semibold text-neutral-700">
                              <th className="py-1.5 pr-2 w-6">#</th>
                              <th className="py-1.5 pr-3">Medicine</th>
                              <th className="py-1.5 pr-3">Dosage &amp; Timing</th>
                              <th className="py-1.5 pr-2 text-center">Duration</th>
                              <th className="py-1.5 text-right">Qty</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200">
                            {prescription.prescription_items.map((med, i) => (
                              <tr key={med.id}>
                                <td className="py-2 pr-2 text-neutral-500 tabular-nums align-top">
                                  {i + 1}.
                                </td>
                                <td className="py-2 pr-3 align-top">
                                  <p className="font-semibold text-neutral-900">
                                    {med.dosage_form ? `${med.dosage_form}. ` : ""}
                                    {med.medicine_name} {med.strength}
                                  </p>
                                  {med.instructions && (
                                    <p className="text-[11px] text-neutral-600 mt-0.5">
                                      {med.instructions}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2 pr-3 text-neutral-800 align-top">
                                  {med.dose_regimen} ({med.timing})
                                </td>
                                <td className="py-2 pr-2 text-center tabular-nums align-top">
                                  {med.duration_days} days
                                </td>
                                <td className="py-2 text-right font-semibold tabular-nums align-top">
                                  {med.quantity}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    {(prescription.advice || prescription.follow_up_date) && (
                      <div className="border-t border-neutral-200 pt-2.5 text-xs space-y-1">
                        {prescription.advice && (
                          <p className="text-neutral-800 whitespace-pre-wrap">
                            <span className="font-semibold">Advice: </span>
                            {prescription.advice}
                          </p>
                        )}
                        {prescription.follow_up_date && (
                          <p className="font-semibold text-neutral-900 tabular-nums">
                            Next Review: {formatDate(prescription.follow_up_date)}
                            {prescription.follow_up_notes ? ` (${prescription.follow_up_notes})` : ""}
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

          {/* Clean Footer */}
          <footer className="mt-3 flex items-end justify-between border-t border-neutral-300 pt-3 text-[11px] text-neutral-600">
            <div>
              <p className="text-neutral-800">
                Please bring Ref No <span className="font-mono font-bold">#{visit.patients.ref_no}</span> on your next visit.
              </p>
              <p className="mt-0.5">
                {settings.hospital_name} · {settings.phone}
                {totalPages > 1 ? ` · Page 1 of ${totalPages}` : ""}
              </p>
            </div>
            <div className="text-right">
              <div className="mb-1 h-7 w-40 border-b border-neutral-400" />
              <p className="font-medium text-neutral-800">Doctor&apos;s Signature</p>
            </div>
          </footer>
        </article>

        {/* OPTIONAL ATTACHED EXTRA PAGES */}
        {extraPages.map((pg, idx) => (
          <article
            key={pg.id}
            className="print-surface print-op-page-1 print-page-break mx-auto flex min-h-[275mm] w-full flex-col justify-between border border-neutral-300 bg-white p-8 sm:p-[12mm] print:p-0 shadow-sm text-neutral-900"
          >
            <div className="flex flex-col flex-1">
              <header className="flex items-center justify-between gap-4 border-b-2 border-[#17504f] pb-2.5">
                <div className="flex items-center gap-2.5">
                  <img src="/brand/logo-mark.png" alt="Swetha Hospitals" className="h-8 w-auto object-contain" />
                  <div>
                    <p className="text-sm font-bold text-[#17504f] leading-none">
                      <span className="text-[#e24b0e]">SWETHA</span> HOSPITALS
                    </p>
                    <p className="text-[11px] text-neutral-600 mt-0.5">
                      #{visit.patients.ref_no} · {visit.patients.name} ({visit.patients.age}y/{visit.patients.gender}) · {visit.doctors.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-neutral-700">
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
                <h2 className="hidden print:block text-xs font-bold uppercase tracking-wide text-neutral-900">
                  {pg.heading}
                </h2>
              </div>

              {pg.kind === "photo" && pg.imageUrl ? (
                <div className="flex-1 flex flex-col items-center justify-center p-2">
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
                    placeholder="Type continuation prescription or clinical notes here before printing..."
                    className="no-print flex-1 min-h-[195mm] text-xs leading-relaxed bg-white text-neutral-900"
                  />
                  <div className="hidden print:block whitespace-pre-wrap text-xs leading-relaxed text-neutral-900">
                    {pg.notes || " "}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col pt-2">
                  <span className="text-2xl font-serif font-bold italic text-[#17504f] select-none">
                    ℞ <span className="text-xs font-sans not-italic font-normal text-neutral-500">(Continued)</span>
                  </span>
                </div>
              )}
            </div>

            <footer className="mt-3 flex items-end justify-between border-t border-neutral-300 pt-2.5 text-[11px] text-neutral-600">
              <span>
                Ref #{visit.patients.ref_no} · {formatDate(visit.visit_date)} · Page {idx + 2} of {totalPages}
              </span>
              <div className="text-right">
                <div className="mb-1 h-7 w-40 border-b border-neutral-400" />
                <p className="font-medium text-neutral-800">Doctor&apos;s Signature</p>
              </div>
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
