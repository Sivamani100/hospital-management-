"use client";

import * as React from "react";
import jsQR from "jsqr";
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Eye,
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
import {
  parseIdOcrText,
  parseIdQrPayload,
  type ParsedIdData,
} from "@/lib/id-card-parser";

function createCanvasPair(img: HTMLImageElement): {
  colorCanvas: HTMLCanvasElement;
  ocrCanvas: HTMLCanvasElement;
} {
  const maxDim = 1800;
  const srcW = img.naturalWidth || 900;
  const srcH = img.naturalHeight || 600;
  const scale = Math.max(1, Math.min(2.2, maxDim / Math.max(srcW, srcH)));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const colorCtx = colorCanvas.getContext("2d");
  if (colorCtx) colorCtx.drawImage(img, 0, 0, w, h);

  // High-contrast grayscale improves Tesseract accuracy dramatically on colored Aadhaar/PAN/Voter cards
  const ocrCanvas = document.createElement("canvas");
  ocrCanvas.width = w;
  ocrCanvas.height = h;
  const ocrCtx = ocrCanvas.getContext("2d");
  if (ocrCtx) {
    ocrCtx.filter = "grayscale(100%) contrast(1.42) brightness(1.06)";
    ocrCtx.drawImage(img, 0, 0, w, h);
    ocrCtx.filter = "none";
  }

  return { colorCanvas, ocrCanvas };
}

function rotateCanvas90(source: HTMLCanvasElement): HTMLCanvasElement {
  const rot = document.createElement("canvas");
  rot.width = source.height;
  rot.height = source.width;
  const ctx = rot.getContext("2d");
  if (ctx) {
    ctx.translate(rot.width / 2, rot.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(source, -source.width / 2, -source.height / 2);
  }
  return rot;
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

const SOURCE_LABELS: Record<ParsedIdData["source"], string> = {
  qr: "QR Verified",
  "qr+ocr": "QR + Sarvam AI",
  sarvam_ai: "Sarvam AI + OCR",
  sarvam_vision: "Sarvam Vision",
  ocr: "Smart OCR",
};

export function IdCardScanner({
  onExtracted,
  onReset,
}: {
  onExtracted: (data: ParsedIdData) => void;
  onReset?: () => void;
}) {
  const uploadInputRef = React.useRef<HTMLInputElement>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const backFileInputRef = React.useRef<HTMLInputElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [scanning, setScanning] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [statusText, setStatusText] = React.useState("");
  const [cameraOpen, setCameraOpen] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [extracted, setExtracted] = React.useState<ParsedIdData | null>(null);
  const [showRawText, setShowRawText] = React.useState(false);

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

  const finalizeParsed = React.useCallback(
    (incoming: ParsedIdData, side: "front" | "back") => {
      const merged: ParsedIdData = {
        idType: incoming.idType || extracted?.idType || "govt_id",
        idLabel: incoming.idLabel || extracted?.idLabel || "Govt ID Card",
        idNumberMasked: incoming.idNumberMasked || extracted?.idNumberMasked || "",
        name:
          side === "back" && extracted?.name
            ? extracted.name
            : incoming.name || extracted?.name || "",
        age: incoming.age || extracted?.age || "",
        gender: incoming.gender || extracted?.gender || "",
        phone: incoming.phone || extracted?.phone || "",
        address:
          side === "back"
            ? incoming.address || extracted?.address || ""
            : incoming.address || extracted?.address || "",
        source: incoming.source,
        rawText: incoming.rawText || extracted?.rawText || "",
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
        toast.warning(
          "Could not read fields clearly from this image. Try scanning the Aadhaar QR side or enter details below."
        );
      }
    },
    [extracted, onExtracted]
  );

  const processInputs = async ({
    colorCanvas,
    ocrCanvas,
    rawFile,
    side,
  }: {
    colorCanvas?: HTMLCanvasElement;
    ocrCanvas?: HTMLCanvasElement;
    rawFile?: File;
    side: "front" | "back";
  }) => {
    setScanning(true);
    setProgress(12);
    setStatusText("Checking Aadhaar / Health QR code...");

    try {
      // 1. Decode QR if image canvas exists (catches XML, JSON & numeric UIDAI Secure QR v2)
      let qrRaw = "";
      if (colorCanvas) {
        qrRaw = (await decodeQrFromCanvas(colorCanvas)) ?? "";
        if (!qrRaw && ocrCanvas) {
          qrRaw = (await decodeQrFromCanvas(ocrCanvas)) ?? "";
        }
      }

      const localQr = qrRaw ? parseIdQrPayload(qrRaw) : null;
      const isNumericSecureQr = /^\d{80,}$/.test(qrRaw.trim());

      // 2. Run browser OCR on preprocessed grayscale+contrast image (unless QR already complete or file is PDF)
      let ocrText = "";
      const isPdf =
        Boolean(rawFile) &&
        (rawFile?.type === "application/pdf" || /\.pdf$/i.test(rawFile?.name ?? ""));

      if (ocrCanvas && !isPdf && !localQr?.name && !isNumericSecureQr) {
        setProgress(28);
        setStatusText("Reading text from ID card...");
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker("eng", undefined, {
          logger: (m) => {
            if (m.status === "recognizing text" && typeof m.progress === "number") {
              setProgress(Math.min(75, 28 + Math.round(m.progress * 47)));
            }
          },
        });
        try {
          const firstPass = await worker.recognize(ocrCanvas);
          ocrText = firstPass.data.text ?? "";

          // Retry 90° rotation if card photo was rotated sideways and returned minimal text
          if (ocrText.replace(/\s+/g, "").length < 22) {
            setStatusText("Retrying rotated ID orientation...");
            const rotated = rotateCanvas90(ocrCanvas);
            const secondPass = await worker.recognize(rotated);
            if ((secondPass.data.text ?? "").length > ocrText.length) {
              ocrText = secondPass.data.text ?? "";
            }
          }
        } finally {
          await worker.terminate();
        }
      }

      // 3. Call Sarvam AI + Secure QR backend (/api/op/parse-id)
      setProgress(84);
      setStatusText(
        isPdf
          ? "Reading PDF via Sarvam Vision..."
          : isNumericSecureQr
            ? "Decoding UIDAI Secure Aadhaar QR..."
            : "Extracting fields with Sarvam AI..."
      );

      let serverResult: ParsedIdData | null = null;
      try {
        const shouldSendFile =
          Boolean(rawFile) &&
          (isPdf || (!qrRaw && ocrText.replace(/\s+/g, "").length < 25));

        let res: Response;
        if (shouldSendFile && rawFile) {
          const form = new FormData();
          form.append("qrRaw", qrRaw);
          form.append("ocrText", ocrText);
          form.append("file", rawFile, rawFile.name);
          res = await fetch("/api/op/parse-id", { method: "POST", body: form });
        } else {
          res = await fetch("/api/op/parse-id", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ qrRaw, ocrText }),
          });
        }

        if (res.ok) {
          serverResult = (await res.json()) as ParsedIdData;
        }
      } catch {
        // Transparently fall back to local parser below
      }

      setProgress(100);

      if (serverResult) {
        finalizeParsed(serverResult, side);
        return;
      }

      // Fallback if network offline
      const localOcr = ocrText ? parseIdOcrText(ocrText) : null;
      const fallback: ParsedIdData = {
        idType: localQr?.idType ?? localOcr?.idType ?? "govt_id",
        idLabel: localQr?.idLabel ?? localOcr?.idLabel ?? "Govt ID Card",
        idNumberMasked: localQr?.idNumberMasked || localOcr?.idNumberMasked || "",
        name: localQr?.name || localOcr?.name || "",
        age: localQr?.age || localOcr?.age || "",
        gender: localQr?.gender || localOcr?.gender || "",
        phone: localQr?.phone || localOcr?.phone || "",
        address: localQr?.address || localOcr?.address || "",
        source: localQr && localOcr ? "qr+ocr" : localQr ? "qr" : "ocr",
        rawText: ocrText || localQr?.rawText || "",
      };
      finalizeParsed(fallback, side);
    } catch {
      toast.error("Could not scan ID proof. Try a clearer photo or enter details below.");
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

    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const isImage =
      file.type.startsWith("image/") || /\.(png|jpe?g|webp|heic)$/i.test(file.name);

    if (!isImage && !isPdf) {
      toast.error("Please select an ID image (JPG, PNG, WebP) or PDF (e-Aadhaar / DigiLocker).");
      return;
    }

    if (isPdf) {
      if (side === "front") setPreviewUrl(null);
      await processInputs({ rawFile: file, side });
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageFromSource(objectUrl);
      const { colorCanvas, ocrCanvas } = createCanvasPair(img);
      if (side === "front") {
        setPreviewUrl(colorCanvas.toDataURL("image/jpeg", 0.85));
      }
      await processInputs({ colorCanvas, ocrCanvas, rawFile: file, side });
    } catch {
      toast.error("Failed to open image file.");
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleOpenCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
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
      cameraInputRef.current?.click();
    }
  };

  const handleCaptureCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = video.videoWidth;
    rawCanvas.height = video.videoHeight;
    const rawCtx = rawCanvas.getContext("2d");
    if (!rawCtx) return;
    rawCtx.drawImage(video, 0, 0, rawCanvas.width, rawCanvas.height);

    const previewDataUrl = rawCanvas.toDataURL("image/jpeg", 0.9);
    setPreviewUrl(previewDataUrl);
    stopCamera();

    rawCanvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `id-proof-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        try {
          const img = await loadImageFromSource(previewDataUrl);
          const { colorCanvas, ocrCanvas } = createCanvasPair(img);
          await processInputs({
            colorCanvas,
            ocrCanvas,
            rawFile: capturedFile,
            side: "front",
          });
        } catch {
          toast.error("Failed to process captured ID photo.");
        }
      },
      "image/jpeg",
      0.9
    );
  };

  const handleClearScan = () => {
    setExtracted(null);
    setPreviewUrl(null);
    setShowRawText(false);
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
            <p className="text-sm font-semibold text-foreground flex flex-wrap items-center gap-1.5">
              Scan Govt ID Proof (Auto-Fill Patient Details)
              <Badge
                variant="outline"
                className="text-[10px] border-brand-teal/30 bg-card text-brand-teal"
              >
                <Sparkles className="h-2.5 w-2.5 mr-1" /> QR + Sarvam AI
              </Badge>
            </p>
            <p className="text-xs text-muted-foreground">
              Supports Aadhaar (Secure QR, Photo &amp; e-Aadhaar PDF), Voter ID, PAN, Driving Licence &amp; ABHA.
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

      {/* Action Buttons — separate gallery/PDF upload from camera */}
      {!cameraOpen && (
        <div className="flex flex-wrap gap-2">
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => void handleFileChange(e, "front")}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void handleFileChange(e, "front")}
          />
          <input
            ref={backFileInputRef}
            type="file"
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => void handleFileChange(e, "back")}
          />

          <Button
            type="button"
            size="sm"
            disabled={scanning}
            onClick={() => uploadInputRef.current?.click()}
          >
            {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Upload Card Photo / PDF
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={scanning}
            onClick={() => cameraInputRef.current?.click()}
            className="bg-card"
          >
            <Camera className="h-3.5 w-3.5" />
            Take Photo
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={scanning}
            onClick={handleOpenCamera}
            className="bg-card"
          >
            <ScanLine className="h-3.5 w-3.5 text-brand-teal" />
            Live Scanner
          </Button>

          {extracted && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={scanning}
              onClick={() => backFileInputRef.current?.click()}
              className="bg-card"
            >
              <CreditCard className="h-3.5 w-3.5 text-brand-orange" />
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
        <div className="rounded-lg border border-brand-teal/25 bg-card p-3.5 space-y-2.5">
          <div className="flex items-start gap-3">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Scanned ID card"
                className="h-14 w-20 shrink-0 rounded border border-border object-cover"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-teal shrink-0" />
                  <span className="text-xs font-semibold text-foreground">
                    {extracted.idLabel}
                    {extracted.idNumberMasked ? ` · ${extracted.idNumberMasked}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px]">
                    {SOURCE_LABELS[extracted.source] ?? extracted.source}
                  </Badge>
                  {extracted.rawText && (
                    <button
                      type="button"
                      onClick={() => setShowRawText((s) => !s)}
                      className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      {showRawText ? "Hide Text" : "Raw Text"}
                    </button>
                  )}
                </div>
              </div>
              <div className="grid gap-1 text-xs sm:grid-cols-2 text-muted-foreground">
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
          </div>

          {showRawText && extracted.rawText && (
            <pre className="max-h-28 overflow-auto rounded-md border border-border bg-muted/40 p-2 text-[10px] text-muted-foreground whitespace-pre-wrap">
              {extracted.rawText}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
