"use client";

import * as React from "react";
import { PrintToolbar } from "@/components/print-toolbar";
import {
  cn,
  formatDateTime,
  formatINRStrict,
  GENDER_LABELS,
} from "@/lib/utils";
import type { BillWithItems, HospitalSettings } from "@/types/hospital";

const BILL_TITLES: Record<string, string> = {
  op: "OP Consultation Receipt",
  lab: "Laboratory Test Bill",
  pharmacy: "Pharmacy Tax Invoice",
};

export function PrintBillClient({
  bill,
  settings,
  backHref,
}: {
  bill: BillWithItems;
  settings: HospitalSettings;
  backHref: string;
}) {
  const [format, setFormat] = React.useState<"thermal" | "a5" | "a4">(
    (settings.default_bill_format as "thermal" | "a5" | "a4") || "thermal"
  );

  const isThermal = format === "thermal";
  const pageSizeCss =
    format === "thermal"
      ? "@media print { @page { size: 80mm auto; margin: 3mm; } }"
      : format === "a5"
        ? "@media print { @page { size: A5 portrait; margin: 8mm; } }"
        : "@media print { @page { size: A4 portrait; margin: 10mm; } }";

  return (
    <div className="min-h-screen bg-[#f2f4f4] print:bg-white">
      <style dangerouslySetInnerHTML={{ __html: pageSizeCss }} />
      <PrintToolbar
        title={`${BILL_TITLES[bill.bill_type] ?? "Bill"} — ${bill.bill_number}`}
        backHref={backHref}
        format={format}
        onFormatChange={setFormat}
      />

      <div className="mx-auto my-6 flex justify-center px-4 print:my-0 print:px-0">
        <article
          className={cn(
            "print-surface rounded-lg border border-border bg-white shadow-sm text-brand-ink",
            isThermal && "print-thermal w-[80mm] p-3.5 text-[11px] leading-snug",
            format === "a5" && "w-full max-w-[148mm] p-6 text-xs",
            format === "a4" && "w-full max-w-[210mm] min-h-[275mm] p-8 sm:p-[12mm] text-sm"
          )}
        >
          {/* Hospital Header */}
          <header
            className={cn(
              "border-b border-brand-teal pb-3",
              isThermal ? "text-center" : "flex items-start justify-between gap-4"
            )}
          >
            <div className={cn(isThermal ? "flex flex-col items-center" : "flex items-start gap-3")}>
              <img
                src="/brand/logo-mark.png"
                alt="Swetha Hospitals"
                className={cn("object-contain", isThermal ? "h-8 mb-1.5" : "h-10")}
              />
              <div>
                <h1 className={cn("font-bold tracking-tight text-brand-teal leading-none", isThermal ? "text-sm" : "text-lg")}>
                  <span className="text-brand-orange">SWETHA</span> HOSPITALS
                </h1>
                <p className="mt-1 text-[10px] text-brand-graphite">
                  {settings.address_line_1}
                </p>
                {!isThermal && (
                  <p className="text-[10px] text-brand-graphite">
                    {settings.address_line_2}
                  </p>
                )}
                <p className="text-[10px] text-brand-graphite">
                  {settings.phone}
                  {settings.gstin ? ` · GSTIN: ${settings.gstin}` : ""}
                </p>
                {bill.bill_type === "pharmacy" && settings.drug_license_no && (
                  <p className="text-[10px] text-brand-graphite">
                    DL No: {settings.drug_license_no}
                  </p>
                )}
              </div>
            </div>

            {!isThermal && (
              <div className="text-right shrink-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-teal">
                  {BILL_TITLES[bill.bill_type] ?? "Receipt"}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-brand-ink">
                  {bill.bill_number}
                </p>
                <p className="mt-0.5 text-[11px] text-brand-graphite tabular-nums">
                  {formatDateTime(bill.created_at)}
                </p>
              </div>
            )}
          </header>

          {isThermal && (
            <div className="border-b border-dashed border-border py-2 text-center">
              <p className="font-semibold uppercase tracking-wide text-[11px]">
                {BILL_TITLES[bill.bill_type]}
              </p>
              <p className="font-mono font-bold mt-0.5">{bill.bill_number}</p>
              <p className="text-[10px] text-brand-graphite tabular-nums">
                {formatDateTime(bill.created_at)}
              </p>
            </div>
          )}

          {/* Patient Block */}
          {bill.patients && (
            <section
              className={cn(
                "border-b border-dashed border-border py-2.5",
                isThermal ? "space-y-0.5 text-[11px]" : "grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#f7f9f9] px-3 mt-3 rounded border-b-0 border border-border"
              )}
            >
              <div>
                <span className="text-muted-foreground text-[10px] uppercase tracking-wider">Ref No: </span>
                <span className="font-mono font-bold tabular-nums">{bill.patients.ref_no}</span>
              </div>
              <div>
                <span className="text-muted-foreground text-[10px] uppercase tracking-wider">Patient: </span>
                <span className="font-semibold">{bill.patients.name}</span>
              </div>
              <div>
                <span className="text-muted-foreground text-[10px] uppercase tracking-wider">Age/Sex: </span>
                <span className="tabular-nums">
                  {bill.patients.age} / {GENDER_LABELS[bill.patients.gender] ?? bill.patients.gender}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground text-[10px] uppercase tracking-wider">Phone: </span>
                <span className="tabular-nums">{bill.patients.phone}</span>
              </div>
            </section>
          )}

          {/* Line Items */}
          <table className={cn("w-full border-collapse", isThermal ? "mt-2 text-[11px]" : "mt-5 text-xs")}>
            <thead>
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="py-1.5 font-medium">Item</th>
                {!isThermal && <th className="py-1.5 font-medium w-16">Code</th>}
                <th className="py-1.5 text-center font-medium w-10">Qty</th>
                <th className="py-1.5 text-right font-medium w-20">Rate</th>
                <th className="py-1.5 text-right font-medium w-20">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {bill.bill_items.map((it) => (
                <tr key={it.id}>
                  <td className="py-2 pr-2 font-medium text-brand-ink">
                    {it.description}
                    {bill.bill_type === "pharmacy" && it.gst_percent > 0 && (
                      <span className="block text-[9px] font-normal text-muted-foreground">
                        incl. GST {it.gst_percent}%
                      </span>
                    )}
                  </td>
                  {!isThermal && (
                    <td className="py-2 font-mono text-[10px] text-muted-foreground">
                      {it.code ?? "—"}
                    </td>
                  )}
                  <td className="py-2 text-center tabular-nums">{it.quantity}</td>
                  <td className="py-2 text-right tabular-nums text-brand-graphite">
                    {formatINRStrict(it.unit_price)}
                  </td>
                  <td className="py-2 text-right font-semibold tabular-nums">
                    {formatINRStrict(it.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className={cn("mt-3 border-t border-border pt-3 space-y-1", isThermal ? "text-[11px]" : "ml-auto max-w-xs text-xs")}>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatINRStrict(bill.subtotal)}</span>
            </div>
            {Number(bill.tax_total) > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">GST (included)</span>
                <span className="tabular-nums">{formatINRStrict(bill.tax_total)}</span>
              </div>
            )}
            {Number(bill.discount) > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span className="tabular-nums">-{formatINRStrict(bill.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-brand-ink/20 pt-1.5 text-sm font-bold text-brand-ink">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINRStrict(bill.grand_total)}</span>
            </div>
            <div className="flex justify-between pt-1 text-[10px] uppercase tracking-wider text-brand-graphite">
              <span>Status: {bill.payment_status}</span>
              <span>
                {bill.payment_status === "paid"
                  ? `Mode: ${bill.payment_method}`
                  : ""}
              </span>
            </div>
          </div>

          {bill.payment_status === "void" && (
            <div className="mt-4 rounded border border-destructive/40 bg-[#fdf0eb] px-3 py-2 text-center text-xs font-semibold text-destructive">
              VOIDED — {bill.void_reason}
            </div>
          )}

          {/* Footer */}
          <footer className={cn("mt-6 border-t border-dashed border-border pt-3 text-center text-[10px] text-muted-foreground", !isThermal && "flex items-center justify-between text-left")}>
            <p>{settings.bill_footer}</p>
            {!isThermal && <p className="font-medium text-brand-ink">Authorized Signatory</p>}
          </footer>
        </article>
      </div>
    </div>
  );
}
