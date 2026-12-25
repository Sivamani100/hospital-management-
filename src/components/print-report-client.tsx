"use client";

import * as React from "react";
import { Download, ExternalLink, FileText, Image as ImageIcon, Layers } from "lucide-react";
import { PrintToolbar } from "@/components/print-toolbar";
import { Button } from "@/components/ui/button";
import { formatDateTime, GENDER_LABELS } from "@/lib/utils";
import {
  parseStructuredLabResults,
  type HospitalSettings,
  type LabOrderItem,
  type LabReport,
  type Patient,
} from "@/types/hospital";

export interface ReportSheetItem extends LabReport {
  signed_url: string | null;
}

export function PrintReportClient({
  primaryReport,
  allOrderReports,
  orderMeta,
  orderItems,
  patient,
  settings,
  backHref,
}: {
  primaryReport: ReportSheetItem;
  allOrderReports: ReportSheetItem[];
  orderMeta: {
    order_number: string;
    status: string;
    clinical_notes: string | null;
    sample_collected_at: string | null;
    completed_at: string | null;
  } | null;
  orderItems: LabOrderItem[];
  patient: Patient;
  settings: HospitalSettings;
  backHref: string;
}) {
  const [mode, setMode] = React.useState<"single" | "full_order">(
    allOrderReports.length > 1 ? "full_order" : "single"
  );
  const [includeScannedImage, setIncludeScannedImage] = React.useState(false);

  const visibleReports =
    mode === "full_order" && allOrderReports.length > 0
      ? allOrderReports
      : [primaryReport];

  const isPdfFile = (r: ReportSheetItem) =>
    r.mime_type === "application/pdf" || /\.pdf$/i.test(r.file_name ?? "");

  const hasAnyStructuredWithAttachment = visibleReports.some(
    (r) => parseStructuredLabResults(r.structured_results).length > 0 && Boolean(r.signed_url)
  );

  return (
    <div className="min-h-screen bg-[#eef0f0] print:bg-white">
      <PrintToolbar
        title={`Lab Report — #${patient.ref_no} ${patient.name}`}
        backHref={backHref}
        extraActions={
          <div className="flex flex-wrap items-center gap-1.5">
            {allOrderReports.length > 1 && (
              <div className="inline-flex items-center rounded-md border border-border bg-muted/60 p-0.5">
                <button
                  type="button"
                  onClick={() => setMode("full_order")}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    mode === "full_order"
                      ? "bg-card text-foreground border border-border/80"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  All Order Reports ({allOrderReports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMode("single")}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    mode === "single"
                      ? "bg-card text-foreground border border-border/80"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  This Sheet Only
                </button>
              </div>
            )}
            {hasAnyStructuredWithAttachment && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setIncludeScannedImage((v) => !v)}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {includeScannedImage ? "Hide Original Slip" : "Show Original Slip"}
              </Button>
            )}
            {primaryReport.signed_url && primaryReport.file_name && (
              <Button asChild size="sm" variant="outline">
                <a
                  href={primaryReport.signed_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={primaryReport.file_name}
                >
                  <Download className="h-3.5 w-3.5" />
                  Original File
                </a>
              </Button>
            )}
          </div>
        }
      />

      <div className="mx-auto my-5 max-w-[210mm] px-3 sm:px-4 print:my-0 print:px-0 space-y-6 print:space-y-0">
        {visibleReports.map((rep, idx) => {
          const isPdf = isPdfFile(rep);
          const structuredRows = parseStructuredLabResults(rep.structured_results);
          const hasStructured = structuredRows.length > 0;
          const fileName = rep.file_name ?? "report-attachment";

          return (
            <article
              key={rep.id}
              className={`print-surface mx-auto flex min-h-[275mm] w-full flex-col justify-between border border-neutral-300 bg-white p-8 sm:p-[12mm] print:p-0 print:min-h-[272mm] shadow-sm text-neutral-900 ${
                idx > 0 ? "print-page-break" : ""
              }`}
            >
              <div className="flex flex-col flex-1">
                {/* Clean Diagnostic Laboratory Letterhead */}
                <header className="flex items-start justify-between gap-4 border-b-2 border-[#17504f] pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/brand/logo-mark.png"
                      alt="Swetha Hospitals"
                      className="h-10 w-auto object-contain"
                    />
                    <div>
                      <h1 className="text-base font-bold text-[#17504f] leading-none">
                        <span className="text-[#e24b0e]">SWETHA</span> HOSPITALS — DIAGNOSTIC LAB
                      </h1>
                      <p className="mt-1 text-[11px] text-neutral-600">
                        {settings.address_line_1} · Ph: {settings.phone}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <p className="font-mono font-bold text-neutral-900">
                      Ref #{patient.ref_no}
                    </p>
                    {orderMeta && (
                      <p className="font-mono text-[11px] text-neutral-600">
                        Order: {orderMeta.order_number}
                      </p>
                    )}
                    <p className="text-[11px] text-neutral-600">
                      {formatDateTime(rep.report_date)} · Sheet {idx + 1}/{visibleReports.length}
                    </p>
                  </div>
                </header>

                {/* Clean Ruled Patient Details */}
                <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-neutral-300 py-2.5 text-xs">
                  <div>
                    <span className="text-neutral-500">Patient: </span>
                    <strong className="text-neutral-900">{patient.name}</strong>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-neutral-500">Age/Sex: </span>
                    <span>{patient.age} yrs / {GENDER_LABELS[patient.gender] ?? patient.gender}</span>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-neutral-500">Phone: </span>
                    <span>{patient.phone}</span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-neutral-500">Test: </span>
                    <strong className="text-neutral-900">{rep.title}</strong>
                  </div>
                </section>

                {idx === 0 && orderItems.length > 0 && (
                  <div className="border-b border-neutral-200 py-1.5 text-[11px] text-neutral-700 flex flex-wrap justify-between gap-2">
                    <span>
                      <strong className="text-neutral-900">Ordered: </strong>
                      {orderItems.map((it) => `${it.test_code_snapshot} (${it.test_name_snapshot})`).join(", ")}
                    </span>
                    {orderMeta?.sample_collected_at && (
                      <span className="tabular-nums text-neutral-600">
                        Sample: {formatDateTime(orderMeta.sample_collected_at)}
                      </span>
                    )}
                  </div>
                )}

                {rep.is_critical && (
                  <div className="mt-2 border-b border-neutral-400 py-1.5 text-xs font-bold text-neutral-900">
                    CRITICAL FINDING — IMMEDIATE CLINICAL REVIEW ADVISED
                  </div>
                )}

                {/* Report Body */}
                {hasStructured ? (
                  <div className="mt-4 flex-1 space-y-4">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-y border-neutral-400 text-left text-[11px] font-bold uppercase tracking-wide text-neutral-800">
                          <th className="py-2 pr-3">Investigation / Parameter</th>
                          <th className="py-2 px-3 text-right">Result</th>
                          <th className="py-2 px-3">Unit</th>
                          <th className="py-2 px-3">Reference Range</th>
                          <th className="py-2 pl-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {structuredRows.map((row, rowIdx) => (
                          <tr key={rowIdx}>
                            <td className="py-2 pr-3 font-medium text-neutral-900">
                              {row.parameter}
                            </td>
                            <td
                              className={`py-2 px-3 text-right font-mono tabular-nums ${
                                row.flag !== "normal" ? "font-bold text-neutral-900" : "text-neutral-900"
                              }`}
                            >
                              {row.value}
                            </td>
                            <td className="py-2 px-3 text-neutral-700">
                              {row.unit || "—"}
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px] text-neutral-700 tabular-nums">
                              {row.reference_range || "—"}
                            </td>
                            <td className="py-2 pl-3 text-center text-[11px] uppercase">
                              {row.flag === "normal" ? "Normal" : <strong>{row.flag}</strong>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {rep.clinical_summary && (
                      <div className="border-t border-neutral-300 pt-2.5 text-xs">
                        <p className="font-bold text-neutral-900">Clinical Impression:</p>
                        <p className="mt-1 text-neutral-800 leading-relaxed whitespace-pre-wrap">
                          {rep.clinical_summary}
                        </p>
                      </div>
                    )}

                    {includeScannedImage && rep.signed_url && !isPdf && (
                      <div className="border border-neutral-300 p-3 text-center">
                        <p className="mb-2 text-[10px] font-semibold uppercase text-neutral-600">
                          Original Scanned Slip ({fileName})
                        </p>
                        <img
                          src={rep.signed_url}
                          alt={`Original slip for ${rep.title}`}
                          className="mx-auto max-h-[115mm] w-auto max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex-1 flex flex-col items-center justify-center p-2">
                    {rep.signed_url ? (
                      isPdf ? (
                        <div className="w-full flex flex-col gap-3">
                          <div className="no-print w-full">
                            <object
                              data={rep.signed_url}
                              type="application/pdf"
                              className="h-[205mm] w-full border border-neutral-300 bg-white"
                            >
                              <iframe
                                src={rep.signed_url}
                                className="h-[205mm] w-full border border-neutral-300 bg-white"
                                title={rep.title}
                              />
                            </object>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border border-neutral-300 bg-white px-3 py-2 text-xs">
                              <span className="font-medium">PDF Attachment: {fileName}</span>
                              <div className="flex gap-2">
                                <Button asChild size="sm" variant="outline">
                                  <a href={rep.signed_url} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="h-3.5 w-3.5" /> Open Full PDF
                                  </a>
                                </Button>
                                <Button asChild size="sm">
                                  <a href={rep.signed_url} download={fileName}>
                                    <Download className="h-3.5 w-3.5" /> Download PDF
                                  </a>
                                </Button>
                              </div>
                            </div>
                          </div>

                          <div className="hidden print:flex flex-col items-center justify-center py-16 text-center space-y-2 border border-neutral-300 p-6">
                            <FileText className="h-10 w-10 text-neutral-700" />
                            <p className="text-sm font-semibold text-neutral-900">
                              Attached Lab PDF Report: {fileName}
                            </p>
                            <p className="text-xs text-neutral-700 max-w-md">
                              This report was uploaded as a PDF document ({rep.title}). Print the original PDF alongside this sheet.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <img
                          src={rep.signed_url}
                          alt={rep.title}
                          className="max-h-[205mm] w-auto max-w-full object-contain"
                        />
                      )
                    ) : (
                      <p className="py-20 text-sm text-neutral-500">
                        Report file could not be loaded.
                      </p>
                    )}
                  </div>
                )}

                {rep.notes && (
                  <p className="mt-2.5 border-t border-neutral-200 pt-2 text-xs text-neutral-700">
                    <strong className="text-neutral-900">Remarks:</strong> {rep.notes}
                  </p>
                )}
              </div>

              <footer className="mt-4 flex items-end justify-between border-t border-neutral-300 pt-2.5 text-[11px] text-neutral-600">
                <span>
                  {settings.hospital_name} Diagnostic Lab · Sheet {idx + 1}/{visibleReports.length}
                </span>
                <div className="text-right">
                  <div className="mb-1 h-6 w-36 border-b border-neutral-400" />
                  <p className="font-medium text-neutral-800">Lab Technician / Pathologist</p>
                </div>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
