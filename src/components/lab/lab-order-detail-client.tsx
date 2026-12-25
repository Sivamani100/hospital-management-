"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  CheckCircle2,
  Download,
  FileDown,
  FileText,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  getCombinedLabTemplate,
  getLabTemplateForTest,
  inferLabFlag,
} from "@/lib/lab-parameter-templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LabStatusBadge,
  PaymentStatusBadge,
  RefNoPill,
} from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useBillDrawer } from "@/components/shared/bill-drawer";
import {
  DiagnosisSlipScanner,
  type ScannedSlipPayload,
} from "@/components/lab/diagnosis-slip-scanner";
import { cn, formatDateTime, GENDER_LABELS } from "@/lib/utils";
import {
  parseStructuredLabResults,
  type LabOrderWithDetails,
  type LabReport,
  type LabResultEntry,
  type LabResultFlag,
} from "@/types/hospital";

type ReportWithUrl = LabReport & { signed_url: string | null };

const FLAG_STYLES: Record<LabResultFlag, string> = {
  normal: "bg-brand-teal-soft text-brand-teal border-brand-teal/25",
  high: "bg-brand-orange-soft text-[#b53a07] border-brand-orange/40",
  low: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/35",
  critical: "bg-destructive/15 text-destructive border-destructive/40 font-semibold",
};

export function LabOrderDetailClient({
  order,
  reports,
}: {
  order: LabOrderWithDetails;
  reports: ReportWithUrl[];
}) {
  const router = useRouter();
  const { openPdfSheet } = useBillDrawer();
  const [completingId, setCompletingId] = React.useState<string | null>(null);
  const [showUploadPanel, setShowUploadPanel] = React.useState(
    order.status === "completed" || reports.length > 0 || true
  );
  const [selectedItemId, setSelectedItemId] = React.useState<string>(
    order.lab_order_items[0]?.id ?? ""
  );
  const [title, setTitle] = React.useState(
    order.lab_order_items[0]
      ? `${order.lab_order_items[0].test_code_snapshot} — ${order.lab_order_items[0].test_name_snapshot}`
      : "Diagnostic Lab Report"
  );
  const [structuredResults, setStructuredResults] = React.useState<LabResultEntry[]>(() => {
    const first = order.lab_order_items[0];
    if (first) {
      return getLabTemplateForTest(
        first.test_code_snapshot,
        first.test_name_snapshot,
        order.patients?.gender
      ).entries;
    }
    return getCombinedLabTemplate(order.lab_order_items, order.patients?.gender).entries;
  });
  const [clinicalSummary, setClinicalSummary] = React.useState(() => {
    const first = order.lab_order_items[0];
    if (first) {
      return (
        getLabTemplateForTest(
          first.test_code_snapshot,
          first.test_name_snapshot,
          order.patients?.gender
        ).defaultSummary ?? ""
      );
    }
    return "";
  });
  const [extractionSource, setExtractionSource] = React.useState<
    "ocr_sarvam" | "ocr_local" | "manual" | null
  >("manual");
  const [editingReportId, setEditingReportId] = React.useState<string | null>(null);
  const [reopeningId, setReopeningId] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState("");
  const [isCritical, setIsCritical] = React.useState(false);
  const [collectingSample, setCollectingSample] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ReportWithUrl | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const reportFormRef = React.useRef<HTMLDivElement>(null);

  const orderedTestContext = React.useMemo(
    () =>
      order.lab_order_items.map((it) => ({
        code: it.test_code_snapshot,
        name: it.test_name_snapshot,
      })),
    [order.lab_order_items]
  );

  const handleCollectSample = async () => {
    setCollectingSample(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_lab_sample_collected", {
        p_lab_order_id: order.id,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Sample collection logged");
      router.refresh();
    } finally {
      setCollectingSample(false);
    }
  };

  const activeItem = React.useMemo(
    () => order.lab_order_items.find((x) => x.id === selectedItemId) ?? null,
    [order.lab_order_items, selectedItemId]
  );

  const applyTemplateForSelection = React.useCallback(
    (itemId: string) => {
      const it = order.lab_order_items.find((x) => x.id === itemId);
      if (it) {
        const tpl = getLabTemplateForTest(
          it.test_code_snapshot,
          it.test_name_snapshot,
          order.patients?.gender
        );
        setStructuredResults(tpl.entries);
        setClinicalSummary(tpl.defaultSummary ?? "");
      } else {
        const combined = getCombinedLabTemplate(
          order.lab_order_items,
          order.patients?.gender
        );
        setStructuredResults(combined.entries);
        setClinicalSummary(combined.defaultSummary ?? "");
      }
      setExtractionSource("manual");
    },
    [order.lab_order_items, order.patients?.gender]
  );

  const handleReopenCompletion = async (itemId?: string) => {
    setReopeningId(itemId ?? "all");
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("reopen_lab_order", {
        p_lab_order_id: order.id,
        p_item_id: itemId ?? undefined,
        p_reason: itemId ? "Reopened individual test from Lab view" : "Reopened completed lab order",
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(
        itemId ? "Test reopened to pending" : "Lab order reopened — you can edit & re-complete"
      );
      router.refresh();
    } finally {
      setReopeningId(null);
    }
  };

  const handleMarkCompleted = async (itemId?: string) => {
    setCompletingId(itemId ?? "all");
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_lab_order_completed", {
        p_lab_order_id: order.id,
        p_item_id: itemId ?? undefined,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      setShowUploadPanel(true);
      toast.success(
        itemId
          ? "Test marked completed — enter test parameters or scan slip"
          : "All tests completed — enter results or scan slip",
        {
          action: {
            label: "Undo",
            onClick: () => {
              void handleReopenCompletion(itemId);
            },
          },
        }
      );
      router.refresh();
    } finally {
      setCompletingId(null);
    }
  };

  const handleItemChange = (itemId: string) => {
    setSelectedItemId(itemId);
    const it = order.lab_order_items.find((x) => x.id === itemId);
    if (it) {
      setTitle(`${it.test_code_snapshot} — ${it.test_name_snapshot}`);
    } else {
      setTitle("Combined Diagnostic Lab Report");
    }
    const hasEnteredAnyValue = structuredResults.some((r) => r.value.trim().length > 0);
    if (!hasEnteredAnyValue && !editingReportId) {
      applyTemplateForSelection(itemId);
    }
  };

  const startEditReport = (report: ReportWithUrl) => {
    setEditingReportId(report.id);
    setSelectedItemId(report.lab_order_item_id ?? "");
    setTitle(report.title);
    setClinicalSummary(report.clinical_summary ?? "");
    setNotes(report.notes ?? "");
    setIsCritical(report.is_critical);
    const parsed = parseStructuredLabResults(report.structured_results);
    if (parsed.length > 0) {
      setStructuredResults(parsed);
    } else if (report.lab_order_item_id) {
      applyTemplateForSelection(report.lab_order_item_id);
    } else {
      setStructuredResults([]);
    }
    setExtractionSource("manual");
    setShowUploadPanel(true);
    reportFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cancelEditReport = () => {
    setEditingReportId(null);
    const first = order.lab_order_items[0];
    setSelectedItemId(first?.id ?? "");
    setTitle(
      first
        ? `${first.test_code_snapshot} — ${first.test_name_snapshot}`
        : "Diagnostic Lab Report"
    );
    applyTemplateForSelection(first?.id ?? "");
    setNotes("");
    setIsCritical(false);
    setFiles([]);
  };

  const handleSlipExtracted = (payload: ScannedSlipPayload) => {
    if (payload.results.length > 0) {
      setStructuredResults(payload.results);
    }
    if (payload.clinicalSummary) {
      setClinicalSummary(payload.clinicalSummary);
    }
    if (payload.isCritical) {
      setIsCritical(true);
    }
    setExtractionSource(payload.source);
    // Keep the scanned slip photo attached alongside the clean typed printable table
    setFiles((prev) => [payload.file, ...prev.filter((f) => f.name !== payload.file.name)]);
  };

  const addParameterRow = () => {
    setStructuredResults((prev) => [
      ...prev,
      {
        parameter: "",
        value: "",
        unit: "",
        reference_range: "",
        flag: "normal",
      },
    ]);
    if (!extractionSource) setExtractionSource("manual");
  };

  const updateParameterRow = (
    index: number,
    patch: Partial<LabResultEntry>
  ) => {
    setStructuredResults((prev) => {
      const next = prev.map((row, i) => {
        if (i !== index) return row;
        const merged = { ...row, ...patch };
        if (patch.value !== undefined && patch.flag === undefined) {
          merged.flag = inferLabFlag(merged.parameter, patch.value, {
            testCode: activeItem?.test_code_snapshot,
            testName: activeItem?.test_name_snapshot,
            patientGender: order.patients?.gender,
            refRange: merged.reference_range,
          });
        }
        return merged;
      });
      if (next.some((r) => r.flag === "critical")) setIsCritical(true);
      return next;
    });
    if (!extractionSource) setExtractionSource("manual");
  };

  const removeParameterRow = (index: number) => {
    setStructuredResults((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList) return;
    const valid = Array.from(fileList).filter((f) => {
      const okType =
        f.type.startsWith("image/") ||
        f.type === "application/pdf" ||
        /\.(png|jpe?g|webp|pdf)$/i.test(f.name);
      if (!okType) {
        toast.error(`${f.name} must be an image (JPG/PNG/WebP) or PDF`);
        return false;
      }
      if (f.size > 15 * 1024 * 1024) {
        toast.error(`${f.name} exceeds 15 MB limit`);
        return false;
      }
      return true;
    });
    setFiles((prev) => [...prev, ...valid]);
  };

  const handleUploadReports = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order.patients) return;

    const cleanStructured = structuredResults
      .map((r) => ({
        ...r,
        parameter: r.parameter.trim(),
        value: r.value.trim(),
        unit: r.unit.trim(),
        reference_range: r.reference_range.trim(),
      }))
      .filter((r) => r.parameter.length > 0 && r.value.length > 0);

    if (files.length === 0 && cleanStructured.length === 0) {
      toast.error("Scan a diagnosis slip, enter at least one result value, or attach a report photo/PDF");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      let lastInsertedReportId: string | null = null;
      let uploadedCount = 0;

      if (editingReportId) {
        let updatedPath: string | undefined;
        let updatedFileName: string | undefined;
        let updatedMime: string | undefined;
        let updatedSize: number | undefined;

        if (files.length > 0 && order.patients) {
          const file = files[0];
          const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const path = `${order.patients.id}/${order.id}/${Date.now()}-${safeName}`;
          const { error: uploadErr } = await supabase.storage
            .from("lab-reports")
            .upload(path, file, {
              contentType: file.type || (ext === "pdf" ? "application/pdf" : "image/jpeg"),
              upsert: false,
            });
          if (uploadErr) {
            toast.error(`File upload failed: ${uploadErr.message}`);
            return;
          }
          updatedPath = path;
          updatedFileName = file.name;
          updatedMime = file.type || (ext === "pdf" ? "application/pdf" : "image/jpeg");
          updatedSize = file.size;
        }

        const { error: updErr } = await supabase
          .from("lab_reports")
          .update({
            lab_order_item_id: selectedItemId || null,
            title: title.trim() || "Diagnostic Lab Report",
            notes: notes.trim() || null,
            clinical_summary: clinicalSummary.trim() || null,
            structured_results:
              cleanStructured.length > 0
                ? (cleanStructured as unknown as import("@/types/database").Json)
                : null,
            extraction_source: extractionSource ?? "manual",
            is_critical:
              isCritical || cleanStructured.some((r) => r.flag === "critical"),
            ...(updatedPath
              ? {
                  file_path: updatedPath,
                  file_name: updatedFileName,
                  mime_type: updatedMime,
                  file_size: updatedSize,
                }
              : {}),
          })
          .eq("id", editingReportId);

        if (updErr) {
          toast.error(`Could not update report: ${updErr.message}`);
          return;
        }

        toast.success("Diagnostic report updated", {
          action: {
            label: "Open Print Sheet",
            onClick: () =>
              openPdfSheet(`/print/report/${editingReportId}`, title.trim() || "Lab Report Sheet"),
          },
        });
        cancelEditReport();
        router.refresh();
        return;
      }

      if (files.length === 0 && cleanStructured.length > 0) {
        // Pure digital structured report sheet (no image attachment needed)
        const { data: insertedRow, error: dbErr } = await supabase
          .from("lab_reports")
          .insert({
            lab_order_id: order.id,
            lab_order_item_id: selectedItemId || null,
            patient_id: order.patients.id,
            title: title.trim() || "Diagnostic Lab Report",
            file_path: null,
            file_name: null,
            mime_type: "application/vnd.swetha.lab-sheet+json",
            file_size: null,
            notes: notes.trim() || null,
            clinical_summary: clinicalSummary.trim() || null,
            structured_results: cleanStructured as unknown as import("@/types/database").Json,
            extraction_source: extractionSource ?? "manual",
            is_critical: isCritical || cleanStructured.some((r) => r.flag === "critical"),
          })
          .select("id")
          .single();

        if (dbErr) {
          toast.error(`Could not save report sheet: ${dbErr.message}`);
        } else {
          lastInsertedReportId = insertedRow?.id ?? null;
          uploadedCount = 1;
        }
      } else {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const path = `${order.patients.id}/${order.id}/${Date.now()}-${i}-${safeName}`;

          const { error: uploadErr } = await supabase.storage
            .from("lab-reports")
            .upload(path, file, {
              contentType: file.type || (ext === "pdf" ? "application/pdf" : "image/jpeg"),
              upsert: false,
            });

          if (uploadErr) {
            toast.error(`Upload failed for ${file.name}: ${uploadErr.message}`);
            continue;
          }

          const reportTitle =
            files.length > 1
              ? `${title.trim() || "Diagnostic Lab Report"} (Page ${i + 1})`
              : title.trim() || "Diagnostic Lab Report";

          // Attach extracted structured values to the first report sheet generated in this submission
          const attachStructured = i === 0 && cleanStructured.length > 0;

          const { data: insertedRow, error: dbErr } = await supabase
            .from("lab_reports")
            .insert({
              lab_order_id: order.id,
              lab_order_item_id: selectedItemId || null,
              patient_id: order.patients.id,
              title: reportTitle,
              file_path: path,
              file_name: file.name,
              mime_type: file.type || (ext === "pdf" ? "application/pdf" : "image/jpeg"),
              file_size: file.size,
              notes: notes.trim() || null,
              clinical_summary: attachStructured ? clinicalSummary.trim() || null : null,
              structured_results: attachStructured
                ? (cleanStructured as unknown as import("@/types/database").Json)
                : null,
              extraction_source: attachStructured ? extractionSource ?? "manual" : null,
              is_critical:
                isCritical ||
                (attachStructured && cleanStructured.some((r) => r.flag === "critical")),
            })
            .select("id")
            .single();

          if (dbErr) {
            toast.error(`Could not save report record: ${dbErr.message}`);
            continue;
          }
          if (insertedRow?.id) lastInsertedReportId = insertedRow.id;
          uploadedCount++;
        }
      }

      if (uploadedCount > 0) {
        await supabase.rpc("mark_lab_order_completed", {
          p_lab_order_id: order.id,
          p_item_id: selectedItemId || undefined,
        });

        const sheetId = lastInsertedReportId;
        toast.success(
          `Saved diagnostic report sheet & sent to OP!`,
          sheetId
            ? {
                action: {
                  label: "Open Print Sheet",
                  onClick: () => openPdfSheet(`/print/report/${sheetId}`, title.trim() || "Lab Report Sheet"),
                },
              }
            : undefined
        );
        setFiles([]);
        applyTemplateForSelection(selectedItemId);
        setNotes("");
        setIsCritical(false);
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteReport = async (report: ReportWithUrl) => {
    setDeletingId(report.id);
    try {
      const supabase = createClient();
      if (report.file_path) {
        await supabase.storage.from("lab-reports").remove([report.file_path]);
      }
      const { error } = await supabase
        .from("lab_reports")
        .delete()
        .eq("id", report.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Report removed");
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Patient & Order Strip */}
      <Card>
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5 items-center">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Ref No
            </p>
            {order.patients && <RefNoPill refNo={order.patients.ref_no} className="mt-1" />}
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Patient
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {order.patients?.name ?? "—"}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {order.patients ? `${GENDER_LABELS[order.patients.gender]} · ${order.patients.age} yrs · ${order.patients.phone}` : ""}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Order No
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
              {order.order_number}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Sent {formatDateTime(order.sent_at ?? order.created_at)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Order Status
            </p>
            <div className="mt-1">
              <LabStatusBadge status={order.status} />
            </div>
          </div>
          <div className="lg:text-right">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Payment
            </p>
            <div className="mt-1 lg:flex lg:justify-end">
              <PaymentStatusBadge status={order.payment_status} />
            </div>
          </div>
        </div>
        {order.clinical_notes && (
          <div className="border-t border-border bg-muted/35 px-5 py-2.5 text-xs text-brand-graphite">
            <span className="font-medium text-foreground">Clinical Notes:</span>{" "}
            {order.clinical_notes}
          </div>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] items-start">
        {/* Left: Test Checklist */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border">
            <div>
              <CardTitle>Ordered Tests ({order.lab_order_items.length})</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Mark tests completed to unlock report photo upload.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {order.status !== "completed" ? (
                <>
                  {!order.sample_collected_at && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={collectingSample}
                      onClick={handleCollectSample}
                    >
                      {collectingSample && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Sample Collected
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={completingId !== null}
                    onClick={() => handleMarkCompleted()}
                  >
                    {completingId === "all" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Completed
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reopeningId !== null}
                  onClick={() => handleReopenCompletion()}
                  title="Clicked Completed by mistake? Reopen this order"
                >
                  {reopeningId === "all" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  Reopen Order
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {order.lab_order_items.map((it) => {
                const done = it.status === "completed";
                return (
                  <li
                    key={it.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                          done
                            ? "border-brand-teal bg-brand-teal text-white"
                            : "border-border bg-card text-muted-foreground"
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono font-semibold">
                            {it.test_code_snapshot}
                          </Badge>
                          <p className="truncate text-sm font-medium text-foreground">
                            {it.test_name_snapshot}
                          </p>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {it.category_snapshot}
                          {it.completed_at ? ` · Completed ${formatDateTime(it.completed_at)}` : ""}
                        </p>
                      </div>
                    </div>

                    {!done ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={completingId !== null || reopeningId !== null}
                        onClick={() => handleMarkCompleted(it.id)}
                      >
                        {completingId === it.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Mark Done"
                        )}
                      </Button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Badge variant="default">Done</Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                          disabled={reopeningId !== null}
                          onClick={() => handleReopenCompletion(it.id)}
                          title="Undo Done & reopen this test"
                        >
                          {reopeningId === it.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3 w-3" />
                          )}
                          Reopen
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* Right: Scan Diagnosis Slip / Structured Results & Upload Panel */}
        <Card ref={reportFormRef} className={showUploadPanel ? "border-brand-teal/40" : ""}>
          <CardHeader className="pb-3 border-b border-border bg-muted/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <ScanLine className="h-4 w-4 text-brand-teal" />
                {editingReportId
                  ? "Edit Saved Diagnostic Report"
                  : "Enter Test Values / Scan Slip & Send to OP"}
              </CardTitle>
              {editingReportId && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={cancelEditReport}
                  className="h-7 px-2.5 text-xs"
                >
                  Cancel Edit
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Parameters, units, and gender reference ranges automatically adjust per test ({activeItem ? activeItem.test_code_snapshot : "Combined"}). Values auto-flag High / Low / Critical.
            </p>
          </CardHeader>

          <CardContent className="p-5">
            {!showUploadPanel ? (
              <div className="space-y-3 py-4 text-center">
                <p className="text-xs text-muted-foreground">
                  Click <span className="font-semibold text-foreground">Completed</span> once the test is done to scan the slip and send results.
                </p>
                <Button
                  size="sm"
                  onClick={() => handleMarkCompleted()}
                  disabled={completingId !== null}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Completed &amp; Scan Slip
                </Button>
              </div>
            ) : (
              <form onSubmit={handleUploadReports} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="rep-test">Linked Test</Label>
                  <Select
                    id="rep-test"
                    value={selectedItemId}
                    onChange={(e) => handleItemChange(e.target.value)}
                  >
                    {order.lab_order_items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.test_code_snapshot} — {it.test_name_snapshot}
                      </option>
                    ))}
                    <option value="">Combined Report (All Tests)</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rep-title">Report Sheet Title</Label>
                  <Input
                    id="rep-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. CUE — Complete Urine Examination"
                    required
                  />
                </div>

                {/* Smart Diagnosis Slip Scanner (Phone Camera + Live Scanner + Photo Upload) */}
                <DiagnosisSlipScanner
                  orderedTests={orderedTestContext}
                  onExtracted={handleSlipExtracted}
                  onClear={() => {
                    setStructuredResults([]);
                    setClinicalSummary("");
                    setExtractionSource(null);
                  }}
                />

                {/* Extracted / Manual Structured Diagnostic Parameters */}
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Test Parameters ({structuredResults.length})
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {activeItem
                          ? `Template: ${activeItem.test_code_snapshot} (${activeItem.test_name_snapshot})`
                          : "Combined order parameters"}{" "}
                        · Flags update automatically from values.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => applyTemplateForSelection(selectedItemId)}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-brand-teal" />
                        Load {activeItem ? activeItem.test_code_snapshot : "Combined"} Template
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={addParameterRow}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Parameter
                      </Button>
                    </div>
                  </div>

                  {structuredResults.length > 0 && (
                    <div className="space-y-2">
                      {structuredResults.map((row, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-border bg-card p-2.5 space-y-2"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_0.9fr_0.7fr] gap-2">
                            <Input
                              value={row.parameter}
                              onChange={(e) =>
                                updateParameterRow(idx, { parameter: e.target.value })
                              }
                              placeholder="Parameter (e.g. Hemoglobin)"
                              className="h-8 text-xs"
                            />
                            <Input
                              value={row.value}
                              onChange={(e) =>
                                updateParameterRow(idx, { value: e.target.value })
                              }
                              placeholder="Observed Value"
                              className="h-8 text-xs font-semibold"
                            />
                            <Input
                              value={row.unit}
                              onChange={(e) =>
                                updateParameterRow(idx, { unit: e.target.value })
                              }
                              placeholder="Unit (g/dL)"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Input
                              value={row.reference_range}
                              onChange={(e) =>
                                updateParameterRow(idx, {
                                  reference_range: e.target.value,
                                })
                              }
                              placeholder="Normal Range (e.g. 12.0 - 16.0)"
                              className="h-7 text-[11px] flex-1 min-w-[140px]"
                            />
                            <div className="flex items-center gap-1.5">
                              <select
                                aria-label="Result flag"
                                value={row.flag}
                                onChange={(e) =>
                                  updateParameterRow(idx, {
                                    flag: e.target.value as LabResultFlag,
                                  })
                                }
                                className={cn(
                                  "h-7 rounded-md border px-2 text-[11px] font-medium cursor-pointer",
                                  FLAG_STYLES[row.flag]
                                )}
                              >
                                <option value="normal">Normal</option>
                                <option value="high">High (H)</option>
                                <option value="low">Low (L)</option>
                                <option value="critical">Critical (!)</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => removeParameterRow(idx)}
                                aria-label="Remove parameter"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label htmlFor="rep-summary" className="text-xs">
                      Clinical Impression / Summary (printed on report sheet)
                    </Label>
                    <Textarea
                      id="rep-summary"
                      value={clinicalSummary}
                      onChange={(e) => setClinicalSummary(e.target.value)}
                      placeholder="Auto-filled from scanned slip or enter pathologist summary..."
                      className="min-h-[56px] text-xs bg-card"
                    />
                  </div>
                </div>

                {/* Additional Raw PDF / Photo Attachments (optional when structured results exist) */}
                <div className="space-y-2">
                  <Label className="text-xs">Attach Additional Photo / Multi-Page PDF (optional)</Label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Add PDF / Image
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Extra Page Photo
                    </Button>
                  </div>

                  {files.length > 0 && (
                    <ul className="divide-y divide-border rounded-md border border-border bg-muted/25">
                      {files.map((f, idx) => (
                        <li
                          key={`${f.name}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <span className="truncate font-medium text-foreground">
                            {f.name}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setFiles((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-muted-foreground hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rep-notes">Lab Technician Remarks (optional)</Label>
                  <Textarea
                    id="rep-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional internal / sheet note"
                    className="min-h-[52px]"
                  />
                </div>

                <label className="flex items-center gap-2.5 rounded-md border border-brand-orange/30 bg-brand-orange-soft/60 px-3 py-2 text-xs text-[#9a3207] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCritical}
                    onChange={(e) => setIsCritical(e.target.checked)}
                    className="h-4 w-4 accent-[#e24b0e]"
                  />
                  <span className="font-medium">
                    Flag as Critical / Urgent value (alerts OP Reception immediately)
                  </span>
                </label>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={
                    uploading ||
                    (files.length === 0 &&
                      structuredResults.filter((r) => r.parameter.trim() && r.value.trim())
                        .length === 0)
                  }
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {editingReportId
                        ? "Updating Diagnostic Report..."
                        : "Generating Report Sheet & Sending to OP..."}
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      {editingReportId
                        ? "Update Report Sheet"
                        : "Save Report Sheet & Send to OP"}
                    </>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Uploaded Reports Preview */}
      <Card>
        <CardHeader className="pb-3 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <CardTitle>Uploaded &amp; Scanned Reports ({reports.length})</CardTitle>
          {reports.length > 0 && (
            <Button asChild size="sm" variant="orange">
              <Link href={`/print/report/${reports[0].id}`}>
                <FileDown className="h-3.5 w-3.5" />
                Full Order Report Sheet PDF
              </Link>
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-5">
          {reports.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No reports uploaded yet"
              description="Scan a diagnosis slip or upload photos to generate printable sheets for OP."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reports.map((r) => {
                const fileName = r.file_name ?? "";
                const mime = r.mime_type ?? "";
                const isPdf = mime === "application/pdf" || /\.pdf$/i.test(fileName);
                const parsedRows = parseStructuredLabResults(r.structured_results);

                return (
                <div
                  key={r.id}
                  className="overflow-hidden rounded-lg border border-border bg-card flex flex-col"
                >
                  <div className="aspect-[4/3] bg-muted/40 flex items-center justify-center overflow-hidden border-b border-border p-2">
                    {parsedRows.length > 0 ? (
                      <div className="h-full w-full overflow-hidden rounded border border-border bg-white p-2.5 text-[10px] text-brand-ink flex flex-col justify-between">
                        <div className="flex items-center justify-between border-b border-brand-teal/30 pb-1">
                          <span className="font-bold text-brand-teal uppercase tracking-wide">
                            Digital Lab Sheet
                          </span>
                          <Badge variant="outline" className="text-[9px]">
                            {parsedRows.length} params
                          </Badge>
                        </div>
                        <div className="space-y-1 my-auto py-1">
                          {parsedRows.slice(0, 4).map((row, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2">
                              <span className="truncate font-medium">{row.parameter}</span>
                              <span className="font-mono font-semibold shrink-0">
                                {row.value} {row.unit}
                              </span>
                            </div>
                          ))}
                          {parsedRows.length > 4 && (
                            <p className="text-[9px] text-muted-foreground">
                              +{parsedRows.length - 4} more parameters...
                            </p>
                          )}
                        </div>
                        {r.clinical_summary && (
                          <p className="truncate border-t border-border pt-1 text-[9px] text-muted-foreground">
                            {r.clinical_summary}
                          </p>
                        )}
                      </div>
                    ) : r.signed_url && mime.startsWith("image/") ? (
                      <img
                        src={r.signed_url}
                        alt={r.title}
                        className="h-full w-full object-cover rounded"
                      />
                    ) : isPdf ? (
                      <div className="flex flex-col items-center gap-1.5 text-brand-orange">
                        <FileText className="h-10 w-10" />
                        <span className="rounded bg-brand-orange-soft px-2 py-0.5 font-mono text-[10px] font-bold">
                          PDF · {fileName || "Document"}
                        </span>
                      </div>
                    ) : (
                      <FileText className="h-10 w-10 text-muted-foreground" />
                    )}
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-foreground line-clamp-2">
                          {r.title}
                        </p>
                        {r.is_critical && (
                          <Badge variant="orange" className="text-[9px] shrink-0">
                            Critical
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                        {formatDateTime(r.report_date)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/print/report/${r.id}`}>
                            <Printer className="h-3.5 w-3.5" />
                            Sheet PDF
                          </Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startEditReport(r)}
                          title="Edit report values & remarks"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {r.signed_url && fileName && (
                          <Button asChild variant="outline" size="sm" title="Download original file">
                            <a href={r.signed_url} download={fileName}>
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={deletingId === r.id}
                        onClick={() => setDeleteTarget(r)}
                      >
                        {deletingId === r.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete uploaded report?"
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}"${deleteTarget.file_name ? ` (${deleteTarget.file_name})` : ""} from Laboratory and OP Reception?`
            : ""
        }
        confirmLabel="Delete Report"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await handleDeleteReport(deleteTarget);
        }}
      />
    </div>
  );
}
