"use client";

import * as React from "react";
import {
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ScanLine,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { parseLabSlipText } from "@/lib/lab-slip-parser";
import type { LabResultEntry } from "@/types/hospital";

export interface ScannedSlipPayload {
  results: LabResultEntry[];
  clinicalSummary: string;
  isCritical: boolean;
  detectedTitle: string;
  source: "ocr_sarvam" | "ocr_local";
  file: File;
  rawText: string;
}

function preprocessSlipCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const maxDim = 1800;
  const srcW = img.naturalWidth || 900;
  const srcH = img.naturalHeight || 700;
  const scale = Math.max(1, Math.min(2.2, maxDim / Math.max(srcW, srcH)));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.filter = "grayscale(100%) contrast(1.35) brightness(1.04)";
    ctx.drawImage(img, 0, 0, w, h);
    ctx.filter = "none";
  }
  return canvas;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read slip photo"));
    img.src = src;
  });
}

export function DiagnosisSlipScanner({
  orderedTests,
  onExtracted,
  onClear,
}: {
  orderedTests: { code?: string; name?: string }[];
  onExtracted: (payload: ScannedSlipPayload) => void;
  onClear?: () => void;
}) {
  const phoneCameraRef = React.useRef<HTMLInputElement>(null);
  const uploadInputRef = React.useRef<HTMLInputElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [scanning, setScanning] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [statusText, setStatusText] = React.useState("");
  const [cameraOpen, setCameraOpen] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [lastSummary, setLastSummary] = React.useState<{
    count: number;
    source: string;
  } | null>(null);

  const stopCamera = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  React.useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const runOcrAndParse = async (file: File, canvas: HTMLCanvasElement) => {
    setScanning(true);
    setProgress(15);
    setStatusText("Reading diagnosis slip text...");

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", undefined, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setProgress(Math.min(78, 15 + Math.round(m.progress * 63)));
          }
        },
      });

      let ocrText = "";
      try {
        const res = await worker.recognize(canvas);
        ocrText = res.data.text ?? "";
      } finally {
        await worker.terminate();
      }

      setProgress(86);
      setStatusText("Extracting test parameters & ranges...");

      let parsed: {
        results: LabResultEntry[];
        clinicalSummary: string;
        isCritical: boolean;
        detectedTitle: string;
        source: "ocr_sarvam" | "ocr_local";
      } | null = null;

      try {
        const apiRes = await fetch("/api/lab/parse-slip", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ocrText, orderedTests }),
        });
        if (apiRes.ok) {
          parsed = (await apiRes.json()) as {
            results: LabResultEntry[];
            clinicalSummary: string;
            isCritical: boolean;
            detectedTitle: string;
            source: "ocr_sarvam" | "ocr_local";
          };
        }
      } catch {
        // Fallback to local parser below
      }

      if (!parsed) {
        const local = parseLabSlipText(ocrText, orderedTests);
        parsed = { ...local, source: "ocr_local" };
      }

      setProgress(100);
      setLastSummary({
        count: parsed.results.length,
        source: parsed.source === "ocr_sarvam" ? "Sarvam AI + OCR" : "Smart Slip OCR",
      });

      onExtracted({
        ...parsed,
        file,
        rawText: ocrText,
      });

      if (parsed.results.length > 0) {
        toast.success(
          `Extracted ${parsed.results.length} parameter${parsed.results.length === 1 ? "" : "s"} from diagnosis slip`
        );
      } else {
        toast.warning(
          "Slip scanned — photo attached. Could not read numeric values clearly; you can review or add rows below."
        );
      }
    } catch {
      toast.error("Could not scan diagnosis slip. Please try a clearer photo.");
    } finally {
      setScanning(false);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
      toast.error("Please capture or upload an image (JPG, PNG, WebP) to scan.");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    try {
      const img = await loadImage(url);
      const canvas = preprocessSlipCanvas(img);
      await runOcrAndParse(file, canvas);
    } catch {
      toast.error("Unable to open the selected slip photo.");
    }
  };

  const handleOpenLiveCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      phoneCameraRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      phoneCameraRef.current?.click();
    }
  };

  const handleCaptureLiveFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = video.videoWidth;
    rawCanvas.height = video.videoHeight;
    const rawCtx = rawCanvas.getContext("2d");
    if (!rawCtx) return;
    rawCtx.drawImage(video, 0, 0, rawCanvas.width, rawCanvas.height);

    const previewDataUrl = rawCanvas.toDataURL("image/jpeg", 0.92);
    setPreviewUrl(previewDataUrl);
    stopCamera();

    rawCanvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `diagnosis-slip-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        try {
          const img = await loadImage(previewDataUrl);
          const ocrCanvas = preprocessSlipCanvas(img);
          await runOcrAndParse(capturedFile, ocrCanvas);
        } catch {
          toast.error("Failed to process captured photo.");
        }
      },
      "image/jpeg",
      0.92
    );
  };

  const handleReset = () => {
    setPreviewUrl(null);
    setLastSummary(null);
    setProgress(0);
    setStatusText("");
    if (phoneCameraRef.current) phoneCameraRef.current.value = "";
    if (uploadInputRef.current) uploadInputRef.current.value = "";
    onClear?.();
  };

  return (
    <div className="rounded-xl border border-brand-teal/30 bg-brand-teal-soft/35 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal text-white">
            <ScanLine className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              Smart Diagnosis Slip Scanner
              <Badge variant="outline" className="text-[10px] border-brand-teal/30 bg-card text-brand-teal">
                <Sparkles className="h-2.5 w-2.5 mr-1" /> Auto-Extract
              </Badge>
            </p>
            <p className="text-[11px] text-muted-foreground">
              Scan a lab slip or analyzer printout with your phone camera to auto-fill structured printable results.
            </p>
          </div>
        </div>

        {(previewUrl || lastSummary) && (
          <Button type="button" size="sm" variant="ghost" onClick={handleReset} className="h-7 px-2 text-xs">
            <RotateCcw className="h-3 w-3" /> Reset Scan
          </Button>
        )}
      </div>

      <input
        ref={phoneCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />

      {!cameraOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Button
            type="button"
            size="sm"
            disabled={scanning}
            onClick={() => phoneCameraRef.current?.click()}
            className="w-full"
          >
            <Camera className="h-3.5 w-3.5" />
            Phone Camera Scan
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={scanning}
            onClick={handleOpenLiveCamera}
            className="w-full bg-card"
          >
            <ScanLine className="h-3.5 w-3.5 text-brand-teal" />
            Live Scanner
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={scanning}
            onClick={() => uploadInputRef.current?.click()}
            className="w-full bg-card"
          >
            <Upload className="h-3.5 w-3.5" />
            Scan Slip Image
          </Button>
        </div>
      )}

      {cameraOpen && (
        <div className="relative overflow-hidden rounded-lg border border-brand-teal bg-black">
          <video ref={videoRef} playsInline muted className="w-full max-h-[260px] object-cover" />
          <div className="flex items-center justify-between gap-2 bg-black/80 px-3 py-2">
            <Button type="button" size="sm" variant="ghost" onClick={stopCamera} className="text-white hover:bg-white/15">
              <X className="h-3.5 w-3.5" /> Cancel
            </Button>
            <Button type="button" size="sm" variant="orange" onClick={handleCaptureLiveFrame}>
              <Camera className="h-3.5 w-3.5" /> Capture &amp; Extract
            </Button>
          </div>
        </div>
      )}

      {scanning && (
        <div className="rounded-lg border border-border bg-card p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-brand-teal">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {statusText || "Scanning..."}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {progress}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-brand-teal transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {previewUrl && !scanning && (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5">
          <img
            src={previewUrl}
            alt="Scanned diagnosis slip"
            className="h-14 w-14 shrink-0 rounded object-cover border border-border"
          />
          <div className="min-w-0 flex-1">
            {lastSummary ? (
              <>
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-teal shrink-0" />
                  {lastSummary.count > 0
                    ? `${lastSummary.count} test value${lastSummary.count === 1 ? "" : "s"} extracted & ready to print`
                    : "Slip attached — review parameters below"}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Engine: {lastSummary.source} · Edit any value below before sending to OP.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Slip photo attached.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
