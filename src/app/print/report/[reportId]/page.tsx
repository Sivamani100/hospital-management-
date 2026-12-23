import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintToolbar } from "@/components/print-toolbar";
import { formatDateTime, GENDER_LABELS } from "@/lib/utils";
import type { LabReport, Patient } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function PrintReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  const { staff, settings } = await requireStaff(["op_staff", "lab_tech", "admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("lab_reports")
    .select("*, patients(*)")
    .eq("id", reportId)
    .maybeSingle();

  if (!data) notFound();

  const report = data as unknown as LabReport & { patients: Patient };
  const { data: signed } = await supabase.storage
    .from("lab-reports")
    .createSignedUrl(report.file_path, 3600);

  const isPdf = report.mime_type === "application/pdf";
  const backHref =
    staff.role === "lab_tech"
      ? `/lab/orders/${report.lab_order_id}`
      : staff.role === "admin"
        ? `/admin/patients/${report.patients.ref_no}`
        : `/op/patient/${report.patients.ref_no}`;

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <PrintToolbar
        title={`Lab Report — #${report.patients.ref_no} ${report.title}`}
        backHref={backHref}
      />

      <div className="mx-auto my-6 max-w-[210mm] px-4 print:my-0 print:px-0">
        <article className="print-surface mx-auto flex min-h-[280mm] w-full flex-col rounded-lg border border-border bg-white p-6 shadow-sm print:p-[8mm]">
          {/* Compact Hospital Header */}
          <header className="flex items-center justify-between gap-4 border-b border-brand-teal pb-3">
            <div className="flex items-center gap-3">
              <img
                src="/brand/logo-mark.png"
                alt="Swetha Hospitals"
                className="h-8 w-auto object-contain"
              />
              <div>
                <h1 className="text-sm font-bold text-brand-teal leading-none">
                  <span className="text-brand-orange">SWETHA</span> HOSPITALS
                </h1>
                <p className="mt-0.5 text-[10px] text-brand-graphite">
                  Diagnostic Laboratory Report · {settings.phone}
                </p>
              </div>
            </div>
            <div className="text-right text-[11px] tabular-nums">
              <p className="font-mono font-bold text-brand-ink">
                Ref #{report.patients.ref_no}
              </p>
              <p className="text-brand-graphite">
                {formatDateTime(report.report_date)}
              </p>
            </div>
          </header>

          {/* Minimal Patient Bar */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-[#f7f9f9] px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <span className="text-muted-foreground">Patient:</span>{" "}
                <strong className="text-brand-ink">{report.patients.name}</strong>
              </span>
              <span className="tabular-nums">
                <span className="text-muted-foreground">Age/Sex:</span>{" "}
                {report.patients.age} / {GENDER_LABELS[report.patients.gender]}
              </span>
              <span className="tabular-nums">
                <span className="text-muted-foreground">Ph:</span>{" "}
                {report.patients.phone}
              </span>
            </div>
            <span className="font-semibold text-brand-teal">{report.title}</span>
          </div>

          {/* Report Image / PDF */}
          <div className="mt-4 flex-1 flex items-start justify-center">
            {signed?.signedUrl ? (
              isPdf ? (
                <iframe
                  src={signed.signedUrl}
                  className="h-[230mm] w-full border border-border rounded"
                  title={report.title}
                />
              ) : (
                <img
                  src={signed.signedUrl}
                  alt={report.title}
                  className="max-h-[235mm] w-auto max-w-full object-contain rounded"
                />
              )
            ) : (
              <p className="py-24 text-sm text-muted-foreground">
                Report file could not be loaded. Please try refreshing.
              </p>
            )}
          </div>

          {report.notes && (
            <p className="mt-3 border-t border-border pt-2 text-[11px] text-brand-graphite">
              <strong className="text-brand-ink">Notes:</strong> {report.notes}
            </p>
          )}
        </article>
      </div>
    </div>
  );
}
