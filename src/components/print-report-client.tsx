"use client";

import * as React from "react";
import { AlertTriangle, Download, ExternalLink, FileText, Layers } from "lucide-react";
import { PrintToolbar } from "@/components/print-toolbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, GENDER_LABELS } from "@/lib/utils";
import type {
  HospitalSettings,
  LabOrderItem,
  LabReport,
  Patient,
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

  const visibleReports =
    mode === "full_order" && allOrderReports.length > 0
      ? allOrderReports
      : [primaryReport];

  const isPdfFile = (r: ReportSheetItem) =>
    r.mime_type === "application/pdf" || /\.pdf$/i.test(r.file_name);

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <PrintToolbar
        title={`Lab Report Sheet — #${patient.ref_no} ${patient.name}`}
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
                      : "text-muted-foreground"
                  }`}
                >
                  <Layers className="h-3 w-3 text-brand-teal" />
                  Full Order ({allOrderReports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMode("single")}
                  className={`rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    mode === "single"
                      ? "bg-card text-foreground border border-border/80"
                      : "text-muted-foreground"
                  }`}
                >
                  This Page
                </button>
              </div>
            )}
            {primaryReport.signed_url && (
              <Button asChild size="sm" variant="outline">
                <a
                  href={primaryReport.signed_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={primaryReport.file_name}
                >
                  <Download className="h-3.5 w-3.5 text-brand-teal" />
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
          return (
            <article
              key={rep.id}
              className={`print-surface mx-auto flex min-h-[268mm] w-full flex-col justify-between rounded-lg border border-border bg-white p-6 shadow-sm text-brand-ink print:p-[6mm] print:min-h-[272mm] ${
                idx > 0 ? "print-page-break" : ""
              }`}
            >
              <div className="flex flex-col flex-1">
                {/* Teal + Orange Laboratory Letterhead */}
                <header className="flex items-start justify-between gap-4 border-b-2 border-brand-teal pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/brand/logo-mark.png"
                      alt="Swetha Hospitals"
                      className="h-10 w-auto object-contain"
                    />
                    <div>
                      <h1 className="text-base font-bold text-brand-teal leading-none">
                        <span className="text-brand-orange">SWETHA</span> HOSPITALS — DIAGNOSTIC LAB
                      </h1>
                      <p className="mt-1 text-[10px] text-brand-graphite">
                        {settings.address_line_1} · Ph: {settings.phone}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-[11px] tabular-nums">
                    <p className="font-mono font-bold text-brand-teal">
                      Ref #{patient.ref_no}
                    </p>
                    {orderMeta && (
                      <p className="font-mono text-[10px] text-brand-graphite">
                        Order: {orderMeta.order_number}
                      </p>
                    )}
                    <p className="text-[10px] text-muted-foreground">
                      {formatDateTime(rep.report_date)} · Sheet {idx + 1}/{visibleReports.length}
                    </p>
                  </div>
                </header>

                {/* Patient & Order Strip */}
                <section className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded border border-border bg-[#f7f9f9] px-3 py-2 text-[11px]">
                  <div>
                    <span className="text-[9px] uppercase text-muted-foreground block">Patient Name</span>
                    <strong className="text-brand-ink">{patient.name}</strong>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-[9px] uppercase text-muted-foreground block">Age / Sex</span>
                    <span>{patient.age} yrs · {GENDER_LABELS[patient.gender] ?? patient.gender}</span>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-[9px] uppercase text-muted-foreground block">Phone</span>
                    <span>{patient.phone}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase text-muted-foreground block">Report Title</span>
                    <span className="font-semibold text-brand-teal">{rep.title}</span>
                  </div>
                </section>

                {/* Ordered Tests Summary on Page 1 */}
                {idx === 0 && orderItems.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded border border-brand-teal/20 bg-brand-teal-soft/40 px-3 py-1.5 text-[10px]">
                    <span className="font-semibold text-brand-teal">Investigations:</span>
                    {orderItems.map((it) => (
                      <Badge key={it.id} variant="outline" className="bg-white text-brand-ink text-[10px] font-mono">
                        {it.test_code_snapshot} — {it.test_name_snapshot}
                      </Badge>
                    ))}
                    {orderMeta?.sample_collected_at && (
                      <span className="ml-auto text-muted-foreground tabular-nums">
                        Sample: {formatDateTime(orderMeta.sample_collected_at)}
                      </span>
                    )}
                  </div>
                )}

                {rep.is_critical && (
                  <div className="mt-2 flex items-center gap-2 rounded border border-brand-orange/50 bg-brand-orange-soft px-3 py-1.5 text-xs font-semibold text-[#9a2e06]">
                    <AlertTriangle className="h-4 w-4 text-brand-orange shrink-0" />
                    CRITICAL / URGENT DIAGNOSTIC FINDING — IMMEDIATE CLINICAL REVIEW ADVISED
                  </div>
                )}

                {/* Report Content: Image OR PDF */}
                <div className="mt-3 flex-1 flex flex-col items-center justify-center rounded border border-border/70 bg-[#fafafa] p-2">
                  {rep.signed_url ? (
                    isPdf ? (
                      <div className="w-full flex flex-col gap-3">
                        {/* Interactive PDF Viewer on Screen */}
                        <div className="no-print w-full">
                          <object
                            data={rep.signed_url}
                            type="application/pdf"
                            className="h-[205mm] w-full rounded border border-border bg-white"
                          >
                            <iframe
                              src={rep.signed_url}
                              className="h-[205mm] w-full rounded border border-border bg-white"
                              title={rep.title}
                            />
                          </object>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-brand-teal/25 bg-brand-teal-soft/50 px-3 py-2 text-xs">
                            <span className="text-brand-teal font-medium">
                              PDF Attachment: {rep.file_name}
                            </span>
                            <div className="flex gap-2">
                              <Button asChild size="sm" variant="outline">
                                <a href={rep.signed_url} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="h-3.5 w-3.5" /> Open Full PDF Tab
                                </a>
                              </Button>
                              <Button asChild size="sm">
                                <a href={rep.signed_url} download={rep.file_name}>
                                  <Download className="h-3.5 w-3.5" /> Download PDF File
                                </a>
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Clean Print Fallback Card when saving cover sheet as PDF */}
                        <div className="hidden print:flex flex-col items-center justify-center py-16 text-center space-y-2 border border-dashed border-brand-teal/40 rounded p-6">
                          <FileText className="h-10 w-10 text-brand-teal" />
                          <p className="text-sm font-semibold text-brand-ink">
                            Attached Lab PDF Report: {rep.file_name}
                          </p>
                          <p className="text-xs text-brand-graphite max-w-md">
                            This diagnostic report was uploaded as a multi-page PDF document ({rep.title}). Print or attach the original PDF file alongside this verified cover sheet.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <img
                        src={rep.signed_url}
                        alt={rep.title}
                        className="max-h-[205mm] w-auto max-w-full object-contain rounded"
                      />
                    )
                  ) : (
                    <p className="py-20 text-sm text-muted-foreground">
                      Report file could not be loaded. Please try refreshing.
                    </p>
                  )}
                </div>

                {rep.notes && (
                  <p className="mt-2.5 rounded border border-border bg-[#f7f9f9] px-3 py-1.5 text-[11px] text-brand-graphite">
                    <strong className="text-brand-ink">Lab Remarks:</strong> {rep.notes}
                  </p>
                )}
              </div>

              <footer className="mt-3 flex items-end justify-between border-t border-brand-teal/40 pt-2 text-[10px] text-muted-foreground">
                <span>
                  {settings.hospital_name} Diagnostic Lab · Verified Report Sheet {idx + 1}/{visibleReports.length}
                </span>
                <div className="text-right">
                  <div className="mb-1 h-6 w-36 border-b border-brand-graphite/40" />
                  <p className="font-medium text-brand-ink">Lab Technician / Pathologist</p>
                </div>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
