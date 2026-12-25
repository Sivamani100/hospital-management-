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
  Printer,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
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
import { formatDateTime, GENDER_LABELS } from "@/lib/utils";
import type { LabOrderWithDetails, LabReport } from "@/types/hospital";

type ReportWithUrl = LabReport & { signed_url: string | null };

export function LabOrderDetailClient({
  order,
  reports,
}: {
  order: LabOrderWithDetails;
  reports: ReportWithUrl[];
}) {
  const router = useRouter();
  const [completingId, setCompletingId] = React.useState<string | null>(null);
  const [showUploadPanel, setShowUploadPanel] = React.useState(
    order.status === "completed" || reports.length > 0
  );
  const [selectedItemId, setSelectedItemId] = React.useState<string>(
    order.lab_order_items[0]?.id ?? ""
  );
  const [title, setTitle] = React.useState(
    order.lab_order_items[0]
      ? `${order.lab_order_items[0].test_code_snapshot} — ${order.lab_order_items[0].test_name_snapshot}`
      : "Lab Report"
  );
  const [notes, setNotes] = React.useState("");
  const [isCritical, setIsCritical] = React.useState(false);
  const [collectingSample, setCollectingSample] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ReportWithUrl | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);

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
          ? "Test marked completed — upload report photos below"
          : "All tests completed — upload report photos now"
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
      setTitle("Combined Lab Report");
    }
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList) return;
    const valid = Array.from(fileList).filter((f) => {
      const okType = f.type.startsWith("image/") || f.type === "application/pdf" || /\.(png|jpe?g|webp|pdf)$/i.test(f.name);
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
    if (files.length === 0) {
      toast.error("Select at least one report photo or PDF");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      let uploadedCount = 0;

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
            ? `${title.trim() || "Lab Report"} (Page ${i + 1})`
            : title.trim() || "Lab Report";

        const { error: dbErr } = await supabase.from("lab_reports").insert({
          lab_order_id: order.id,
          lab_order_item_id: selectedItemId || null,
          patient_id: order.patients.id,
          title: reportTitle,
          file_path: path,
          file_name: file.name,
          mime_type: file.type || (ext === "pdf" ? "application/pdf" : "image/jpeg"),
          file_size: file.size,
          notes: notes.trim() || null,
          is_critical: isCritical,
        });

        if (dbErr) {
          toast.error(`Could not save report record: ${dbErr.message}`);
          continue;
        }
        uploadedCount++;
      }

      if (uploadedCount > 0) {
        // Ensure order & items are marked completed when reports are uploaded
        await supabase.rpc("mark_lab_order_completed", {
          p_lab_order_id: order.id,
          p_item_id: selectedItemId || undefined,
        });

        toast.success(
          `${uploadedCount} report${uploadedCount === 1 ? "" : "s"} uploaded and sent to OP`
        );
        setFiles([]);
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
      await supabase.storage.from("lab-reports").remove([report.file_path]);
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
            {order.status !== "completed" && (
              <div className="flex items-center gap-2">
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
              </div>
            )}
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
                        disabled={completingId !== null}
                        onClick={() => handleMarkCompleted(it.id)}
                      >
                        {completingId === it.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Mark Done"
                        )}
                      </Button>
                    ) : (
                      <Badge variant="default">Done</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* Right: Upload Photos Panel */}
        <Card className={showUploadPanel ? "border-brand-teal/40" : ""}>
          <CardHeader className="pb-3 border-b border-border bg-muted/30">
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-brand-teal" />
              Upload Report Photos
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Uploaded files automatically appear in OP Reception and the patient&apos;s Old Patient profile.
            </p>
          </CardHeader>

          <CardContent className="p-5">
            {!showUploadPanel ? (
              <div className="space-y-3 py-4 text-center">
                <p className="text-xs text-muted-foreground">
                  Click <span className="font-semibold text-foreground">Completed</span> once the test is done to reveal photo upload.
                </p>
                <Button
                  size="sm"
                  onClick={() => handleMarkCompleted()}
                  disabled={completingId !== null}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Completed &amp; Upload Photos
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
                  <Label htmlFor="rep-title">Report Title</Label>
                  <Input
                    id="rep-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. CUE — Complete Urine Examination"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Report Images / PDFs</Label>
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
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus className="h-4 w-4" />
                      Upload Photos
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="h-4 w-4" />
                      Take Photo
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
                  <Label htmlFor="rep-notes">Remarks / Notes (optional)</Label>
                  <Textarea
                    id="rep-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional technician note"
                    className="min-h-[60px]"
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
                  disabled={uploading || files.length === 0}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading &amp; Sending to OP...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload &amp; Send to OP ({files.length})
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
          <CardTitle>Uploaded Reports ({reports.length})</CardTitle>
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
              description="Uploaded photos appear here and immediately in OP Reception."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reports.map((r) => {
                const isPdf = r.mime_type === "application/pdf" || /\.pdf$/i.test(r.file_name);
                return (
                <div
                  key={r.id}
                  className="overflow-hidden rounded-lg border border-border bg-card flex flex-col"
                >
                  <div className="aspect-[4/3] bg-muted/40 flex items-center justify-center overflow-hidden border-b border-border">
                    {r.signed_url && r.mime_type.startsWith("image/") ? (
                      <img
                        src={r.signed_url}
                        alt={r.title}
                        className="h-full w-full object-cover"
                      />
                    ) : isPdf ? (
                      <div className="flex flex-col items-center gap-1.5 text-brand-orange">
                        <FileText className="h-10 w-10" />
                        <span className="rounded bg-brand-orange-soft px-2 py-0.5 font-mono text-[10px] font-bold">
                          PDF · {r.file_name}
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
                        {r.signed_url && (
                          <Button asChild variant="outline" size="sm" title="Download original file">
                            <a href={r.signed_url} download={r.file_name}>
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
            ? `Permanently remove "${deleteTarget.title}" (${deleteTarget.file_name}) from Laboratory and OP Reception?`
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
