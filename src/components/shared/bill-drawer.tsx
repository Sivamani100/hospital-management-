"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Loader2,
  Printer,
  ReceiptText,
  RefreshCw,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BillTypeBadge, PaymentStatusBadge } from "@/components/status-badge";
import { cn, formatDateTime, formatINRStrict, GENDER_LABELS } from "@/lib/utils";
import type { BillPayment, BillWithItems, HospitalSettings } from "@/types/hospital";

type PdfSheetKind = "report" | "op-sheet" | "patient" | "discharge" | "staff";

interface PdfSheetState {
  url: string;
  kind: PdfSheetKind;
  title: string;
  subtitle: string;
}

const PDF_SHEET_META: Record<PdfSheetKind, { title: string; subtitle: string }> = {
  report: {
    title: "Diagnostic Lab Report PDF",
    subtitle: "A4 Printable Sheet · Swetha Hospitals Laboratory",
  },
  "op-sheet": {
    title: "OP Consultation & Rx Sheet",
    subtitle: "A4 Single-Page Case & Prescription Sheet",
  },
  patient: {
    title: "Complete Patient Case Dossier PDF",
    subtitle: "A4 Format · OP, Prescriptions, Lab, Pharmacy & Vitals",
  },
  discharge: {
    title: "IP Discharge Summary PDF",
    subtitle: "A4 Format · Verified Inpatient Summary",
  },
  staff: {
    title: "Staff 360° Profile & Attendance PDF",
    subtitle: "A4 Format · HR Attendance, Leave & Activity Sheet",
  },
};

interface BillDrawerContextValue {
  openBill: (billId: string) => void;
  openPdfSheet: (href: string, title?: string) => void;
  closeBill: () => void;
}

const BillDrawerContext = React.createContext<BillDrawerContextValue>({
  openBill: () => {},
  openPdfSheet: () => {},
  closeBill: () => {},
});

export function useBillDrawer() {
  return React.useContext(BillDrawerContext);
}

const BILL_TITLES: Record<string, string> = {
  op: "OP Consultation Receipt",
  lab: "Laboratory Test Bill",
  pharmacy: "Pharmacy Tax Invoice",
};

export function BillDrawerProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [billId, setBillId] = React.useState<string | null>(null);
  const [pdfSheet, setPdfSheet] = React.useState<PdfSheetState | null>(null);
  const [pdfLoading, setPdfLoading] = React.useState(false);
  const pdfIframeRef = React.useRef<HTMLIFrameElement>(null);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [bill, setBill] = React.useState<BillWithItems | null>(null);
  const [payments, setPayments] = React.useState<BillPayment[]>([]);
  const [settings, setSettings] = React.useState<HospitalSettings | null>(null);
  const [format, setFormat] = React.useState<"thermal" | "a5" | "a4">("thermal");
  const [copied, setCopied] = React.useState(false);
  const [payingMethod, setPayingMethod] = React.useState<"cash" | "upi" | "card" | null>(null);

  const fetchBillDetails = React.useCallback(async (id: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const [billRes, payRes, setRes] = await Promise.all([
        supabase
          .from("bills")
          .select("*, patients(id, ref_no, name, age, gender, phone), bill_items(*)")
          .eq("id", id)
          .maybeSingle(),
        supabase
          .from("bill_payments")
          .select("*")
          .eq("bill_id", id)
          .order("paid_at", { ascending: false }),
        supabase.from("hospital_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (billRes.error || !billRes.data) {
        setBill(null);
        setErrorMsg(billRes.error?.message ?? "Bill not found or access restricted.");
        return;
      }

      const loadedBill = billRes.data as unknown as BillWithItems;
      setBill(loadedBill);
      setPayments((payRes.data ?? []) as BillPayment[]);
      if (setRes.data) {
        const hs = setRes.data as HospitalSettings;
        setSettings(hs);
        if (hs.default_bill_format === "a4" || hs.default_bill_format === "a5" || hs.default_bill_format === "thermal") {
          setFormat(hs.default_bill_format);
        }
      }
    } catch {
      setErrorMsg("Could not load bill details. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const openBill = React.useCallback(
    (id: string) => {
      setPdfSheet(null);
      setBillId(id);
      setBill(null);
      setPayments([]);
      setCopied(false);
      setErrorMsg(null);
      void fetchBillDetails(id);
    },
    [fetchBillDetails]
  );

  const openPdfSheet = React.useCallback((href: string, customTitle?: string) => {
    const cleanHref = href.split("#")[0];
    const kindMatch = cleanHref.match(/^\/print\/(report|op-sheet|patient|discharge|staff)\//);
    const kind = (kindMatch?.[1] as PdfSheetKind | undefined) ?? "report";
    const meta = PDF_SHEET_META[kind];
    setBillId(null);
    setBill(null);
    setPayments([]);
    setPdfLoading(true);
    setPdfSheet({
      url: cleanHref,
      kind,
      title: customTitle || meta.title,
      subtitle: meta.subtitle,
    });
  }, []);

  const closeBill = React.useCallback(() => {
    setBillId(null);
    setPdfSheet(null);
    setPdfLoading(false);
    setBill(null);
    setPayments([]);
  }, []);

  // Intercept normal clicks on any /print/(bill|report|op-sheet|patient|discharge|staff)/... link across the app
  // so every bill and PDF sheet slides open cleanly from the Right Side.
  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (pathname?.startsWith("/print")) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.dataset.billFullpage === "true") return;

      const rawHref = anchor.getAttribute("href") ?? "";
      const match = rawHref.match(
        /^\/print\/(bill|report|op-sheet|patient|discharge|staff)\/([^/?#]+)(?:[?#].*)?$/
      );
      if (!match) return;

      e.preventDefault();
      e.stopPropagation();

      if (match[1] === "bill") {
        openBill(match[2]);
      } else {
        openPdfSheet(rawHref);
      }
    };

    document.addEventListener("click", onDocClick, true);
    return () => document.removeEventListener("click", onDocClick, true);
  }, [pathname, openBill, openPdfSheet]);

  // Escape key & scroll lock while drawer is open
  React.useEffect(() => {
    if (!billId && !pdfSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBill();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [billId, pdfSheet, closeBill]);

  const handlePrintPdfDrawer = () => {
    const frameWin = pdfIframeRef.current?.contentWindow;
    if (frameWin) {
      frameWin.focus();
      frameWin.print();
    } else if (pdfSheet) {
      window.open(pdfSheet.url, "_blank", "noopener,noreferrer");
    }
  };

  const handlePrintFromDrawer = () => {
    document.body.dataset.printingBillDrawer = "true";
    const cleanup = () => {
      delete document.body.dataset.printingBillDrawer;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  const handleCopyBillNo = async () => {
    if (!bill) return;
    try {
      await navigator.clipboard.writeText(bill.bill_number);
      setCopied(true);
      toast.success(`Copied ${bill.bill_number}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy bill number");
    }
  };

  const handleCollectPayment = async (method: "cash" | "upi" | "card") => {
    if (!bill || payingMethod) return;
    setPayingMethod(method);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("bills")
        .update({ payment_status: "paid", payment_method: method })
        .eq("id", bill.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Marked ${bill.bill_number} Paid (${method.toUpperCase()})`);
      await fetchBillDetails(bill.id);
      router.refresh();
    } finally {
      setPayingMethod(null);
    }
  };

  const isThermal = format === "thermal";

  return (
    <BillDrawerContext.Provider value={{ openBill, openPdfSheet, closeBill }}>
      {children}

      {pdfSheet && (
        <div
          id="pdf-sheet-drawer-portal"
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={pdfSheet.title}
        >
          <div
            className="fixed inset-0 bg-[#060606]/45 backdrop-blur-[2px] no-print"
            onClick={closeBill}
          />
          <aside className="bill-drawer-enter relative z-10 flex h-full w-full sm:w-[820px] lg:w-[900px] max-w-[96vw] flex-col border-l border-border bg-background shadow-2xl">
            <header className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3.5 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-foreground truncate">
                    {pdfSheet.title}
                  </h2>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {pdfSheet.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="orange"
                  onClick={handlePrintPdfDrawer}
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Save PDF / Print</span>
                  <span className="sm:hidden">PDF</span>
                </Button>
                <Link
                  href={pdfSheet.url}
                  data-bill-fullpage="true"
                  target="_blank"
                  rel="noreferrer"
                  title="Open in full tab"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={closeBill}
                  aria-label="Close document sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="relative flex-1 bg-[#f2f4f4] dark:bg-[#0d1212] overflow-hidden">
              {pdfLoading && (
                <div className="absolute inset-0 z-10 p-5 space-y-4 bg-background/95">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-48 rounded" />
                    <Skeleton className="h-6 w-28 rounded" />
                  </div>
                  <div className="mx-auto max-w-[720px] rounded-xl border border-border bg-card p-6 space-y-4">
                    <Skeleton className="h-14 w-full rounded" />
                    <Skeleton className="h-20 w-full rounded" />
                    <Skeleton className="h-44 w-full rounded" />
                    <Skeleton className="h-32 w-full rounded" />
                  </div>
                </div>
              )}
              <iframe
                ref={pdfIframeRef}
                src={`${pdfSheet.url}${pdfSheet.url.includes("?") ? "&" : "?"}drawer=1`}
                title={pdfSheet.title}
                onLoad={() => setPdfLoading(false)}
                className="h-full w-full border-0 bg-white"
              />
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 shrink-0">
              <span className="text-[11px] text-muted-foreground truncate">
                Swetha Hospitals · A4 Document Preview
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={closeBill}>
                  Close
                </Button>
                <Button type="button" size="sm" onClick={handlePrintPdfDrawer}>
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </Button>
              </div>
            </footer>
          </aside>
        </div>
      )}

      {billId && (
        <div
          id="bill-drawer-portal"
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Bill Preview Sidebar"
        >
          <style
            dangerouslySetInnerHTML={{
              __html:
                format === "thermal"
                  ? "@media print { @page { size: 80mm auto; margin: 3mm; } }"
                  : format === "a5"
                    ? "@media print { @page { size: A5 portrait; margin: 8mm; } }"
                    : "@media print { @page { size: A4 portrait; margin: 10mm; } }",
            }}
          />
          {/* Backdrop */}
          <div
            className="bill-drawer-backdrop fixed inset-0 bg-[#060606]/45 backdrop-blur-[2px] no-print"
            onClick={closeBill}
          />

          {/* Right Slide-Over Panel */}
          <aside className="bill-drawer-panel bill-drawer-enter relative z-10 flex h-full w-full sm:w-[500px] md:w-[560px] flex-col border-l border-border bg-background shadow-2xl">
            {/* Sticky Header */}
            <header className="bill-drawer-chrome flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3.5 shrink-0 no-print">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-teal-soft text-brand-teal">
                  <ReceiptText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-foreground truncate">
                      {bill ? bill.bill_number : "Loading Bill..."}
                    </h2>
                    {bill && <BillTypeBadge type={bill.bill_type} />}
                    {bill && <PaymentStatusBadge status={bill.payment_status} />}
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {bill
                      ? `${BILL_TITLES[bill.bill_type] ?? "Receipt"} · ${formatDateTime(bill.created_at)}`
                      : "Fetching itemized receipt from hospital ledger"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {bill && (
                  <Link
                    href={`/print/bill/${bill.id}`}
                    data-bill-fullpage="true"
                    target="_blank"
                    rel="noreferrer"
                    title="Open in full tab"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={closeBill}
                  aria-label="Close bill sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Drawer Scroll Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 print:p-0 print:overflow-visible print:bg-white">
              {loading ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3.5">
                    <Skeleton className="h-5 w-32 rounded" />
                    <Skeleton className="h-8 w-40 rounded-md" />
                  </div>
                  <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                    <div className="flex justify-between">
                      <Skeleton className="h-10 w-36 rounded" />
                      <Skeleton className="h-10 w-24 rounded" />
                    </div>
                    <Skeleton className="h-14 w-full rounded-lg" />
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex justify-between gap-4">
                        <Skeleton className="h-4 flex-1 rounded" />
                        <Skeleton className="h-4 w-16 rounded" />
                      </div>
                    ))}
                    <Skeleton className="h-10 w-full rounded-md" />
                  </div>
                </div>
              ) : errorMsg || !bill ? (
                <div className="rounded-xl border border-border bg-card p-6 text-center space-y-3">
                  <p className="text-sm font-medium text-foreground">
                    {errorMsg || "Unable to display bill"}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => billId && fetchBillDetails(billId)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  {/* Format Switcher + Patient Shortcut Bar */}
                  <div className="bill-drawer-chrome flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 no-print">
                    <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs">
                      {(
                        [
                          { id: "thermal", label: "Small Bill (80mm)" },
                          { id: "a5", label: "A5" },
                          { id: "a4", label: "A4" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFormat(opt.id)}
                          className={cn(
                            "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                            format === opt.id
                              ? "bg-brand-teal text-white"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {bill.patients && (
                      <Link
                        href={`/op/patient/${bill.patients.ref_no}`}
                        onClick={closeBill}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/25 bg-brand-teal-soft px-3 py-1 text-xs font-semibold text-brand-teal hover:opacity-90"
                      >
                        Ref #{bill.patients.ref_no} · {bill.patients.name}
                      </Link>
                    )}
                  </div>

                  {/* Pending Collection Quick Action */}
                  {bill.payment_status === "pending" && (
                    <div className="bill-drawer-chrome rounded-xl border border-brand-orange/35 bg-brand-orange-soft/75 p-3.5 space-y-2.5 no-print">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-brand-orange">
                          Payment Pending
                        </span>
                        <span className="font-bold text-foreground tabular-nums">
                          Due: {formatINRStrict(bill.grand_total)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(["cash", "upi", "card"] as const).map((m) => (
                          <Button
                            key={m}
                            type="button"
                            size="sm"
                            variant={m === "cash" ? "default" : "outline"}
                            disabled={Boolean(payingMethod)}
                            onClick={() => handleCollectPayment(m)}
                            className="text-xs uppercase"
                          >
                            {payingMethod === m ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            {m}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Authentic Classic Hospital Receipt Sheet */}
                  <div className="flex justify-center">
                    <article
                      className={cn(
                        "print-surface w-full border border-neutral-300 bg-white text-neutral-900 shadow-xs",
                        isThermal
                          ? "print-thermal max-w-[80mm] p-3.5 text-[11px] leading-snug"
                          : format === "a5"
                            ? "max-w-[148mm] p-5 text-xs"
                            : "p-6 text-xs"
                      )}
                    >
                      <header
                        className={cn(
                          "pb-2.5",
                          isThermal
                            ? "border-b border-dashed border-neutral-400 text-center"
                            : "flex items-start justify-between gap-3 border-b-2 border-[#17504f]"
                        )}
                      >
                        <div className={cn(isThermal ? "flex flex-col items-center" : "flex items-center gap-2.5")}>
                          <img
                            src="/brand/logo-mark.png"
                            alt="Swetha Hospitals"
                            className={cn("object-contain", isThermal ? "h-7 mb-1" : "h-9")}
                          />
                          <div>
                            <h3 className={cn("font-bold tracking-tight text-[#17504f] leading-none", isThermal ? "text-sm" : "text-base")}>
                              <span className="text-[#e24b0e]">SWETHA</span> HOSPITALS
                            </h3>
                            <p className="mt-1 text-[10px] text-neutral-600">
                              {settings?.address_line_1 ?? "Swetha Hospitals Campus"}
                            </p>
                            {!isThermal && settings?.address_line_2 && (
                              <p className="text-[10px] text-neutral-600">
                                {settings.address_line_2}
                              </p>
                            )}
                            <p className="text-[10px] text-neutral-600">
                              Ph: {settings?.phone ?? "+91 90000 00000"}
                              {settings?.gstin ? ` · GSTIN: ${settings.gstin}` : ""}
                            </p>
                            {bill.bill_type === "pharmacy" && settings?.drug_license_no && (
                              <p className="text-[10px] text-neutral-600">
                                DL No: {settings.drug_license_no}
                              </p>
                            )}
                          </div>
                        </div>

                        {!isThermal && (
                          <div className="text-right shrink-0">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-900">
                              {BILL_TITLES[bill.bill_type] ?? "Receipt"}
                            </p>
                            <p className="mt-0.5 font-mono text-xs font-bold text-neutral-900">
                              {bill.bill_number}
                            </p>
                            <p className="mt-0.5 text-[10px] text-neutral-600 tabular-nums">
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

                      {bill.patients && (
                        <section
                          className={cn(
                            "py-2",
                            isThermal
                              ? "border-b border-dashed border-neutral-400 space-y-0.5 text-[11px]"
                              : "border-b border-neutral-300 grid grid-cols-2 gap-2 text-xs mt-1"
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

                      <table className={cn("w-full border-collapse", isThermal ? "mt-2 text-[11px]" : "mt-4 text-xs")}>
                        <thead>
                          <tr
                            className={cn(
                              "text-left text-[10px] uppercase tracking-wider text-neutral-600",
                              isThermal ? "border-b border-dashed border-neutral-400" : "border-b border-neutral-400"
                            )}
                          >
                            <th className="py-1.5 font-semibold">Item</th>
                            {!isThermal && <th className="py-1.5 font-semibold w-14">Code</th>}
                            <th className="py-1.5 text-center font-semibold w-9">Qty</th>
                            <th className="py-1.5 text-right font-semibold w-16">Rate</th>
                            <th className="py-1.5 text-right font-semibold w-16">Amt</th>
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
                                <td className="py-1.5 font-mono text-[10px] text-neutral-500">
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

                      <div
                        className={cn(
                          "mt-3 pt-2.5 space-y-1",
                          isThermal
                            ? "border-t border-dashed border-neutral-400 text-[11px]"
                            : "border-t border-neutral-300 ml-auto max-w-[230px] text-xs"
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
                        {Number(bill.refunded_amount) > 0 && (
                          <div className="flex justify-between text-neutral-700">
                            <span>Refunded</span>
                            <span className="tabular-nums">-{formatINRStrict(bill.refunded_amount)}</span>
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
                        <div className="mt-3 border border-neutral-400 px-3 py-1.5 text-center text-[11px] font-semibold text-neutral-900">
                          VOIDED — {bill.void_reason}
                        </div>
                      )}

                      <footer className="mt-4 border-t border-dashed border-neutral-300 pt-2.5 text-center text-[10px] text-neutral-600">
                        <p>{settings?.bill_footer ?? "Thank you for choosing Swetha Hospitals."}</p>
                      </footer>
                    </article>
                  </div>

                  {/* Payment & Refund History */}
                  {payments.length > 0 && (
                    <div className="bill-drawer-chrome rounded-xl border border-border bg-card p-3.5 space-y-2 no-print">
                      <p className="text-xs font-semibold text-foreground">
                        Payment Ledger ({payments.length})
                      </p>
                      <div className="space-y-1.5 text-xs">
                        {payments.map((pm) => (
                          <div
                            key={pm.id}
                            className="flex items-center justify-between rounded-lg border border-border/70 bg-background px-2.5 py-1.5"
                          >
                            <div>
                              <Badge variant={pm.is_refund ? "orange" : "outline"} className="uppercase text-[10px]">
                                {pm.is_refund ? "Refund" : pm.payment_method}
                              </Badge>
                              <span className="ml-2 text-[11px] text-muted-foreground tabular-nums">
                                {formatDateTime(pm.paid_at)}
                              </span>
                            </div>
                            <span
                              className={cn(
                                "font-semibold tabular-nums",
                                pm.is_refund ? "text-brand-orange" : "text-brand-teal"
                              )}
                            >
                              {pm.is_refund ? "-" : "+"}
                              {formatINRStrict(pm.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sticky Footer Actions */}
            <footer className="bill-drawer-chrome flex items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 shrink-0 no-print">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!bill}
                onClick={handleCopyBillNo}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-brand-teal" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Bill No"}
              </Button>

              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={closeBill}>
                  Close
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!bill}
                  onClick={handlePrintFromDrawer}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Receipt
                </Button>
              </div>
            </footer>
          </aside>
        </div>
      )}
    </BillDrawerContext.Provider>
  );
}
