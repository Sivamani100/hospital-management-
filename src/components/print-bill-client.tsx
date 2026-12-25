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
    <div className="min-h-screen bg-[#eef0f0] print:bg-white">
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
            "print-surface border border-neutral-300 bg-white shadow-sm text-neutral-900",
            isThermal && "print-thermal w-[80mm] p-3.5 text-[11px] leading-snug",
            format === "a5" && "w-full max-w-[148mm] p-6 text-xs",
            format === "a4" && "w-full max-w-[210mm] min-h-[275mm] p-8 sm:p-[12mm] text-xs"
          )}
        >
          {/* Neat Hospital Header */}
          <header
            className={cn(
              "pb-2.5",
              isThermal
                ? "border-b border-dashed border-neutral-400 text-center"
                : "flex items-start justify-between gap-4 border-b-2 border-[#17504f]"
            )}
          >
            <div className={cn(isThermal ? "flex flex-col items-center" : "flex items-center gap-3")}>
              <img
                src="/brand/logo-mark.png"
                alt="Swetha Hospitals"
                className={cn("object-contain", isThermal ? "h-7 mb-1" : "h-10")}
              />
              <div>
                <h1 className={cn("font-bold tracking-tight text-[#17504f] leading-none", isThermal ? "text-sm" : "text-lg")}>
                  <span className="text-[#e24b0e]">SWETHA</span> HOSPITALS
                </h1>
                <p className="mt-1 text-[10px] text-neutral-600">{settings.address_line_1}</p>
                {!isThermal && (
                  <p className="text-[10px] text-neutral-600">{settings.address_line_2}</p>
                )}
                <p className="text-[10px] text-neutral-600">
                  Ph: {settings.phone}
                  {settings.gstin ? ` · GSTIN: ${settings.gstin}` : ""}
                </p>
                {bill.bill_type === "pharmacy" && settings.drug_license_no && (
                  <p className="text-[10px] text-neutral-600">
                    DL No: {settings.drug_license_no}
                  </p>
                )}
              </div>
            </div>

            {!isThermal && (
              <div className="text-right shrink-0">
                <p className="text-xs font-bold uppercase tracking-wide text-neutral-900">
                  {BILL_TITLES[bill.bill_type] ?? "Receipt"}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-neutral-900">
                  {bill.bill_number}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-600 tabular-nums">
                  {formatDateTime(bill.created_at)}
                </p>
              </div>
            )}
          </header>

          {isThermal && (
            <div className="border-b border-dashed border-neutral-400 py-2 text-center">
              <p className="font-bold uppercase tracking-wide text-[11px]">
                {BILL_TITLES[bill.bill_type] ?? "Receipt"}
              </p>
              <p className="font-mono font-bold mt-0.5">{bill.bill_number}</p>
              <p className="text-[10px] text-neutral-600 tabular-nums">
                {formatDateTime(bill.created_at)}
              </p>
            </div>
          )}

          {/* Clean Ruled Patient Info */}
          {bill.patients && (
            <section
              className={cn(
                "py-2",
                isThermal
                  ? "border-b border-dashed border-neutral-400 space-y-0.5 text-[11px]"
                  : "border-b border-neutral-300 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mt-1"
              )}
            >
              <div>
                <span className="text-neutral-500">Ref No: </span>
                <span className="font-mono font-bold tabular-nums">#{bill.patients.ref_no}</span>
              </div>
              <div>
                <span className="text-neutral-500">Patient: </span>
                <span className="font-semibold">{bill.patients.name}</span>
              </div>
              <div>
                <span className="text-neutral-500">Age/Sex: </span>
                <span className="tabular-nums">
                  {bill.patients.age} / {GENDER_LABELS[bill.patients.gender] ?? bill.patients.gender}
                </span>
              </div>
              <div>
                <span className="text-neutral-500">Phone: </span>
                <span className="tabular-nums">{bill.patients.phone}</span>
              </div>
            </section>
          )}

          {/* Clean Itemized Table */}
          <table className={cn("w-full border-collapse", isThermal ? "mt-2 text-[11px]" : "mt-4 text-xs")}>
            <thead>
              <tr
                className={cn(
                  "text-left text-[10px] uppercase tracking-wider text-neutral-600",
                  isThermal ? "border-b border-dashed border-neutral-400" : "border-b border-neutral-400"
                )}
              >
                <th className="py-1.5 font-semibold">Item</th>
                {!isThermal && <th className="py-1.5 font-semibold w-16">Code</th>}
                <th className="py-1.5 text-center font-semibold w-10">Qty</th>
                <th className="py-1.5 text-right font-semibold w-16">Rate</th>
                <th className="py-1.5 text-right font-semibold w-20">Amt</th>
              </tr>
            </thead>
            <tbody className={cn(isThermal ? "divide-y divide-dashed divide-neutral-200" : "divide-y divide-neutral-200")}>
              {bill.bill_items.map((it) => (
                <tr key={it.id}>
                  <td className="py-1.5 pr-2 font-medium text-neutral-900">
                    {it.description}
                    {bill.bill_type === "pharmacy" && it.gst_percent > 0 && (
                      <span className="block text-[9px] font-normal text-neutral-500">
                        GST {it.gst_percent}% incl.
                      </span>
                    )}
                  </td>
                  {!isThermal && (
                    <td className="py-1.5 font-mono text-[11px] text-neutral-500">
                      {it.code ?? "—"}
                    </td>
                  )}
                  <td className="py-1.5 text-center tabular-nums">{it.quantity}</td>
                  <td className="py-1.5 text-right tabular-nums text-neutral-700">
                    {formatINRStrict(it.unit_price)}
                  </td>
                  <td className="py-1.5 text-right font-semibold tabular-nums text-neutral-900">
                    {formatINRStrict(it.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Clean Totals */}
          <div
            className={cn(
              "mt-3 pt-2.5 space-y-1",
              isThermal
                ? "border-t border-dashed border-neutral-400 text-[11px]"
                : "border-t border-neutral-300 ml-auto max-w-xs text-xs"
            )}
          >
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal</span>
              <span className="tabular-nums">{formatINRStrict(bill.subtotal)}</span>
            </div>
            {Number(bill.tax_total) > 0 && (
              <div className="flex justify-between">
                <span className="text-neutral-600">GST (included)</span>
                <span className="tabular-nums">{formatINRStrict(bill.tax_total)}</span>
              </div>
            )}
            {Number(bill.discount) > 0 && (
              <div className="flex justify-between">
                <span className="text-neutral-600">Discount</span>
                <span className="tabular-nums">-{formatINRStrict(bill.discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-neutral-400 pt-1.5 text-sm font-bold text-neutral-900">
              <span>Net Total</span>
              <span className="tabular-nums">{formatINRStrict(bill.grand_total)}</span>
            </div>
            <div className="flex justify-between pt-1 text-[10px] uppercase tracking-wider text-neutral-600">
              <span>Status: {bill.payment_status}</span>
              <span>
                {bill.payment_status === "paid" ? `Mode: ${bill.payment_method}` : ""}
              </span>
            </div>
          </div>

          {bill.payment_status === "void" && (
            <div className="mt-3 border border-neutral-400 px-3 py-1.5 text-center text-xs font-semibold text-neutral-900">
              VOIDED — {bill.void_reason}
            </div>
          )}

          {/* Clean Footer */}
          <footer
            className={cn(
              "mt-5 border-t border-dashed border-neutral-300 pt-2.5 text-[10px] text-neutral-600",
              isThermal ? "text-center" : "flex items-center justify-between text-left"
            )}
          >
            <p>{settings.bill_footer}</p>
            {!isThermal && <p className="font-semibold text-neutral-800">Authorized Signatory</p>}
          </footer>
        </article>
      </div>
    </div>
  );
}
