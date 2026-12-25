"use client";

import * as React from "react";
import jsQR from "jsqr";
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Loader2,
  RotateCcw,
  ScanLine,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  parseIdOcrText,
  parseIdQrPayload,
  type ParsedIdData,
} from "@/lib/id-card-parser";

function preprocessToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const maxDim = 1600;
  const scale = Math.max(1, Math.min(2, maxDim / Math.max(img.naturalWidth || 800, img.naturalHeight || 600)));
  const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas;
}

async function decodeQrFromCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  try {
    if ("BarcodeDetector" in window) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const detector = new (window as any).BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(canvas);
      if (Array.isArray(codes) && codes[0]?.rawValue) {
        return String(codes[0].rawValue);
      }
    }
  } catch {
    // Fallback to jsQR
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth",
  });
  return code?.data ?? null;
}

function loadImageFromSource(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = src;
  });
}

export function IdCardScanner({
  onExtracted,
  onReset,
}: {
  onExtracted: (data: ParsedIdData) => void;
  onReset?: () => void;
}) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const backFileInputRef = React.useRef<HTMLInputElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [scanning, setScanning] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [statusText, setStatusText] = React.useState("");
  const [cameraOpen, setCameraOpen] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [extracted, setExtracted] = React.useState<ParsedIdData | null>(null);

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

  const processCanvas = async (canvas: HTMLCanvasElement, side: "front" | "back") => {
    setScanning(true);
    setProgress(15);
    setStatusText("Checking QR / barcode...");

    try {
      // 1. Try QR decode first
      const qrRaw = await decodeQrFromCanvas(canvas);
      const qrParsed = qrRaw ? parseIdQrPayload(qrRaw) : null;

      setProgress(35);
      setStatusText(qrParsed ? "QR decoded! Verifying text..." : "Reading ID card text (OCR)...");

      // 2. Run OCR with tesseract.js (skip heavy OCR only if QR already gave complete name + age + address)
      let ocrParsed: ParsedIdData | null = null;
      if (!qrParsed || !qrParsed.name || !qrParsed.address) {
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker("eng", undefined, {
          logger: (m) => {
            if (m.status === "recognizing text" && typeof m.progress === "number") {
              setProgress(Math.min(96, 35 + Math.round(m.progress * 60)));
            }
          },
        });
        try {
          const {
            data: { text },
          } = await worker.recognize(canvas);
          ocrParsed = parseIdOcrText(text);
        } finally {
          await worker.terminate();
        }
      }

      setProgress(100);

      // Merge QR + OCR (or merge front + back side cleanly)
      const merged: ParsedIdData = {
        idType: qrParsed?.idType ?? ocrParsed?.idType ?? extracted?.idType ?? "govt_id",
        idLabel: qrParsed?.idLabel ?? ocrParsed?.idLabel ?? extracted?.idLabel ?? "Govt ID Card",
        idNumberMasked:
          qrParsed?.idNumberMasked || ocrParsed?.idNumberMasked || extracted?.idNumberMasked || "",
        name:
          side === "back" && extracted?.name
            ? extracted.name
            : qrParsed?.name || ocrParsed?.name || extracted?.name || "",
        age: qrParsed?.age || ocrParsed?.age || extracted?.age || "",
        gender: qrParsed?.gender || ocrParsed?.gender || extracted?.gender || "",
        phone: qrParsed?.phone || ocrParsed?.phone || extracted?.phone || "",
        address:
          side === "back"
            ? ocrParsed?.address || qrParsed?.address || extracted?.address || ""
            : qrParsed?.address || ocrParsed?.address || extracted?.address || "",
        source: qrParsed && ocrParsed ? "qr+ocr" : qrParsed ? "qr" : "ocr",
        rawText: ocrParsed?.rawText || qrParsed?.rawText || "",
      };

      setExtracted(merged);
      onExtracted(merged);

      const filledFields = [
        merged.name && "Name",
        merged.age && "Age",
        merged.gender && "Gender",
        merged.phone && "Phone",
        merged.address && "Address",
      ].filter(Boolean);

      if (filledFields.length > 0) {
        toast.success(`${merged.idLabel} scanned — filled: ${filledFields.join(", ")}`);
      } else {
        toast.warning("Card image scanned, but text was unclear. Please verify or enter manually.");
      }
    } catch {
      toast.error("Could not scan ID card image. Try a brighter, clearer photo or enter manually.");
    } finally {
      setScanning(false);
      setStatusText("");
    }
  };

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: "front" | "back"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a JPG, PNG, or WebP photo of the ID card.");
      return;
    }

    const url = URL.createObjectURL(file);
    if (side === "front") setPreviewUrl(url);
    try {
      const img = await loadImageFromSource(url);
      const canvas = preprocessToCanvas(img);
      await processCanvas(canvas, side);
    } catch {
      toast.error("Failed to open image file.");
    }
  };

  const handleOpenCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Camera API unavailable in this browser. Use Upload Photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      toast.error("Camera permission denied or unavailable. Please upload a photo instead.");
    }
  };

  const handleCaptureCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setPreviewUrl(canvas.toDataURL("image/jpeg", 0.9));
    stopCamera();
    await processCanvas(canvas, "front");
  };

  const handleClearScan = () => {
    setExtracted(null);
    setPreviewUrl(null);
    setProgress(0);
    stopCamera();
    onReset?.();
  };

  return (
    <div className="rounded-xl border border-brand-teal/30 bg-brand-teal-soft/45 p-4 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-teal text-white">
            <ScanLine className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Scan Govt ID Card (Auto-Fill Patient Details)
            </p>
            <p className="text-xs text-muted-foreground">
              Supports Aadhaar (QR + Photo), Voter ID, PAN, Driving Licence &amp; ABHA Health Card.
            </p>
          </div>
        </div>

        {(extracted || previewUrl) && (
          <Button type="button" size="sm" variant="ghost" onClick={handleClearScan}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Scan
          </Button>
        )}
      </div>

      {/* Camera Live View */}
      {cameraOpen && (
        <div className="relative overflow-hidden rounded-xl border border-border bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-64 object-cover"
          />
          <div className="pointer-events-none absolute inset-4 rounded-lg border-2 border-dashed border-white/70" />
          <div className="flex items-center justify-between gap-2 bg-black/80 px-3 py-2.5">
            <span className="text-[11px] text-white/80">Align ID card inside frame</span>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={stopCamera}>
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={handleCaptureCamera}>
                <Camera className="h-3.5 w-3.5" />
                Capture &amp; Scan
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {!cameraOpen && (
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChange(e, "front")}
          />
          <input
            ref={backFileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChange(e, "back")}
          />

          <Button
            type="button"
            size="sm"
            disabled={scanning}
            onClick={() => fileInputRef.current?.click()}
          >
            {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Upload / Take Card Photo
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={scanning}
            onClick={handleOpenCamera}
          >
            <Camera className="h-3.5 w-3.5" />
            Live Camera Scan
          </Button>

          {extracted && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={scanning}
              onClick={() => backFileInputRef.current?.click()}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Scan Back Side (Address)
            </Button>
          )}
        </div>
      )}

      {/* Progress Bar */}
      {scanning && (
        <div className="space-y-1.5 rounded-lg border border-border bg-card p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-brand-teal">{statusText || "Scanning..."}</span>
            <span className="tabular-nums text-muted-foreground">{progress}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-teal to-brand-orange transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Extracted Preview Summary */}
      {extracted && !scanning && (
        <div className="rounded-lg border border-brand-teal/25 bg-card p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-teal shrink-0" />
              <span className="text-xs font-semibold text-foreground">
                {extracted.idLabel}
                {extracted.idNumberMasked ? ` · ${extracted.idNumberMasked}` : ""}
              </span>
            </div>
            <Badge variant="outline" className="text-[10px] uppercase">
              {extracted.source} extracted
            </Badge>
          </div>
          <div className="grid gap-1.5 text-xs sm:grid-cols-2 text-muted-foreground">
            <p>
              Name: <strong className="text-foreground">{extracted.name || "Not detected"}</strong>
            </p>
            <p>
              Age / Gender:{" "}
              <strong className="text-foreground">
                {extracted.age || "—"} yrs · {extracted.gender || "—"}
              </strong>
            </p>
            <p>
              Phone: <strong className="text-foreground">{extracted.phone || "Enter below"}</strong>
            </p>
            <p className="truncate">
              Address:{" "}
              <strong className="text-foreground">{extracted.address || "Optional"}</strong>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
