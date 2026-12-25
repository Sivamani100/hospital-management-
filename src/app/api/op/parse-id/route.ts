import { NextResponse } from "next/server";
import zlib from "node:zlib";
import { requireStaff } from "@/lib/auth";
import {
  ageFromYearOrDob,
  ID_TYPE_LABELS,
  maskAadhaarNumber,
  normalizeIdGender,
  parseIdOcrText,
  parseIdQrPayload,
  type DetectedIdType,
  type ParsedIdData,
} from "@/lib/id-card-parser";

export const runtime = "nodejs";

function decodeSecureAadhaarQr(qrRaw: string): ParsedIdData | null {
  const trimmed = qrRaw.trim();
  if (!/^\d{80,}$/.test(trimmed)) return null;

  try {
    let hex = BigInt(trimmed).toString(16);
    if (hex.length % 2 !== 0) hex = `0${hex}`;
    const compressed = Buffer.from(hex, "hex");
    const decompressed = zlib.inflateSync(compressed);

    // Split on UIDAI 0xFF field delimiter across first ~20 text segments before binary photo/sig tail
    const segments: string[] = [];
    let start = 0;
    for (let i = 0; i < decompressed.length && segments.length < 22; i++) {
      if (decompressed[i] === 0xff) {
        const chunk = decompressed.subarray(start, i).toString("utf8").replace(/[^\x20-\x7E]/g, "").trim();
        segments.push(chunk);
        start = i + 1;
      }
    }

    if (segments.length < 4) return null;

    // Locate DOB segment (DD-MM-YYYY or DD/MM/YYYY) + Gender (M/F/T) to align V1/V2/V3 versions reliably
    const dobIdx = segments.findIndex((s) => /^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(s));
    const genderIdx =
      dobIdx >= 0 && dobIdx + 1 < segments.length && /^[MFT]$/i.test(segments[dobIdx + 1])
        ? dobIdx + 1
        : segments.findIndex((s) => /^[MFT]$/i.test(s));

    const name =
      dobIdx >= 1 && segments[dobIdx - 1] && !/^\d+$/.test(segments[dobIdx - 1])
        ? segments[dobIdx - 1]
        : segments.find(
            (s, idx) =>
              idx > 0 &&
              idx < (genderIdx > 0 ? genderIdx : 6) &&
              /[A-Za-z]{2,}/.test(s) &&
              !/^V\d$/i.test(s)
          ) ?? "";

    const dob = dobIdx >= 0 ? segments[dobIdx] : "";
    const gender = genderIdx >= 0 ? normalizeIdGender(segments[genderIdx]) : "";

    // Ref ID segment is normally just before Name (last 4 digits of Aadhaar + timestamp)
    const refSeg = dobIdx >= 2 ? segments[dobIdx - 2] : "";
    const last4 = refSeg.length >= 4 ? refSeg.slice(0, 4) : "";
    const masked = /^\d{4}$/.test(last4) ? `XXXX XXXX ${last4}` : "";

    // Address fields follow Gender in UIDAI spec: C/O, District, Landmark, House, Location, Pin, PostOffice, State, Street, SubDist, VTC
    const addrStart = (genderIdx >= 0 ? genderIdx : dobIdx >= 0 ? dobIdx : 3) + 1;
    const addrParts = segments
      .slice(addrStart, addrStart + 12)
      .filter((p) => p.length > 0 && p.length < 90);

    if (!name && !dob) return null;

    return {
      idType: "aadhaar",
      idLabel: ID_TYPE_LABELS.aadhaar,
      idNumberMasked: masked,
      name,
      age: dob ? ageFromYearOrDob(dob) : "",
      gender,
      phone: "",
      address: Array.from(new Set(addrParts)).join(", ").slice(0, 240),
      source: "qr",
      rawText: `UIDAI Secure QR (${name || "Verified"})`,
    };
  } catch {
    return null;
  }
}

async function extractTextViaSarvamVision(file: File, apiKey: string): Promise<string> {
  try {
    const form = new FormData();
    form.append("file", file, file.name || "id-proof");
    form.append("language", "en-IN");
    form.append("output_format", "md");
    form.append("content_type", "printed");

    const submitRes = await fetch("https://api.sarvam.ai/doc-ai/v1/job/parse", {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
      },
      body: form,
    });

    if (!submitRes.ok) return "";
    const submitJson = (await submitRes.json()) as { job_id?: string };
    const jobId = submitJson.job_id;
    if (!jobId) return "";

    for (let attempt = 0; attempt < 10; attempt++) {
      await new Promise((r) => setTimeout(r, 1200));
      const statusRes = await fetch(
        `https://api.sarvam.ai/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`,
        { headers: { "api-subscription-key": apiKey } }
      );
      if (!statusRes.ok) break;
      const statusJson = (await statusRes.json()) as { status?: string; state?: string };
      const st = String(statusJson.status ?? statusJson.state ?? "").toLowerCase();
      if (st === "failed" || st === "error") break;
      if (st === "completed" || st === "done" || st === "succeeded") {
        const resRes = await fetch(
          `https://api.sarvam.ai/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`,
          { headers: { "api-subscription-key": apiKey } }
        );
        if (!resRes.ok) break;
        const resultBody = await resRes.text();
        try {
          const parsed = JSON.parse(resultBody) as Record<string, unknown>;
          const content =
            parsed.markdown ??
            parsed.text ??
            parsed.content ??
            (Array.isArray(parsed.pages)
              ? parsed.pages
                  .map((p) => (p as Record<string, unknown>).text ?? (p as Record<string, unknown>).markdown ?? "")
                  .join("\n")
              : "");
          return String(content ?? "").trim() || resultBody;
        } catch {
          return resultBody.trim();
        }
      }
    }
  } catch {
    // Graceful fallback
  }
  return "";
}

function sanitizeDetectedType(raw: unknown): DetectedIdType {
  const v = String(raw ?? "").toLowerCase();
  if (v.includes("aadhaar")) return "aadhaar";
  if (v.includes("voter") || v.includes("epic")) return "voter";
  if (v.includes("pan")) return "pan";
  if (v.includes("driving") || v.includes("dl")) return "driving_licence";
  if (v.includes("abha")) return "abha";
  return "govt_id";
}

async function structureTextWithSarvamAi(
  rawText: string,
  apiKey: string
): Promise<Partial<ParsedIdData> | null> {
  if (!rawText.trim() || rawText.trim().length < 6) return null;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const prompt = [
      "Extract Indian government ID card patient demographic details from noisy OCR text.",
      "Supported cards: Aadhaar Card, Voter ID (EPIC), PAN Card, Driving Licence, ABHA Health Card.",
      "Return ONLY strict valid JSON (no markdown fences) matching:",
      '{"idType":"aadhaar|voter|pan|driving_licence|abha|govt_id","idNumber":"string","name":"string","dobOrYear":"string","age":"string","gender":"M|F|O|","phone":"string","address":"string"}',
      "Rules:",
      "- Ignore Telugu/Hindi OCR gibberish or single-letter artifacts; pick the real English person full name.",
      "- For Aadhaar, Name is usually right above DOB/Year of Birth; ignore 'Government of India' / 'Unique Identification' / 'Father' / 'Husband'.",
      "- Do NOT treat Aadhaar 12-digit number or Issue/Download Date as phone number or DOB.",
      "- Phone must only be a valid 10-digit Indian mobile number starting with 6-9 if actually printed on the card.",
      `- Current reference year is ${new Date().getFullYear()}. Compute age if DOB or birth year is present.`,
      "",
      "OCR TEXT:",
      rawText.slice(0, 8000),
    ].join("\n");

    const res = await fetch("https://api.sarvam.ai/v2/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: "sarvam-105b",
        temperature: 0.05,
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content:
              "You extract Indian government ID demographic fields cleanly and return strict JSON only.",
          },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const obj = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    const idType = sanitizeDetectedType(obj.idType);
    const idNumRaw = String(obj.idNumber ?? "").trim();
    const idNumberMasked =
      idType === "aadhaar" && idNumRaw.replace(/\D/g, "").length === 12
        ? maskAadhaarNumber(idNumRaw)
        : idNumRaw.slice(0, 30);

    const dobOrYear = String(obj.dobOrYear ?? "").trim();
    const rawAge = String(obj.age ?? "").replace(/\D/g, "");
    const computedAge =
      (dobOrYear ? ageFromYearOrDob(dobOrYear) : "") ||
      (rawAge && Number(rawAge) >= 0 && Number(rawAge) <= 125 ? rawAge : "");

    const phoneDigits = String(obj.phone ?? "").replace(/\D/g, "").slice(-10);
    const phone = /^[6-9]\d{9}$/.test(phoneDigits) ? phoneDigits : "";

    const rawName = String(obj.name ?? "")
      .replace(/[^A-Za-z.\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    return {
      idType,
      idLabel: ID_TYPE_LABELS[idType],
      idNumberMasked,
      name: rawName,
      age: computedAge,
      gender: normalizeIdGender(String(obj.gender ?? "")),
      phone,
      address: String(obj.address ?? "").trim().slice(0, 240),
    };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    await requireStaff(["op_staff", "admin"]);

    let qrRaw = "";
    let ocrText = "";
    let uploadedFile: File | null = null;

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      qrRaw = String(formData.get("qrRaw") ?? "");
      ocrText = String(formData.get("ocrText") ?? "");
      const f = formData.get("file");
      if (f instanceof File && f.size > 0) uploadedFile = f;
    } else {
      const body = (await req.json()) as { qrRaw?: string; ocrText?: string };
      qrRaw = String(body.qrRaw ?? "");
      ocrText = String(body.ocrText ?? "");
    }

    // 1. Try QR decode first (Aadhaar Secure QR v2 binary OR XML OR ABHA JSON)
    const qrParsed = qrRaw
      ? decodeSecureAadhaarQr(qrRaw) ?? parseIdQrPayload(qrRaw)
      : null;

    const apiKey = process.env.SARVAM_API_KEY?.trim() ?? "";

    // 2. If PDF or thin browser OCR (< 25 chars) and file provided, run Sarvam Vision OCR
    let effectiveText = ocrText.trim();
    let usedVision = false;
    if (
      apiKey &&
      uploadedFile &&
      !qrParsed?.name &&
      (effectiveText.length < 25 ||
        uploadedFile.type === "application/pdf" ||
        /\.pdf$/i.test(uploadedFile.name))
    ) {
      const visionText = await extractTextViaSarvamVision(uploadedFile, apiKey);
      if (visionText.length > effectiveText.length) {
        effectiveText = visionText;
        usedVision = true;
      }
    }

    // 3. Parse text deterministically + refine with Sarvam AI
    const localParsed = effectiveText ? parseIdOcrText(effectiveText) : null;
    const aiParsed =
      apiKey && effectiveText && (!qrParsed || !qrParsed.name || !qrParsed.age || !qrParsed.address)
        ? await structureTextWithSarvamAi(effectiveText, apiKey)
        : null;

    const idType =
      qrParsed?.idType ?? aiParsed?.idType ?? localParsed?.idType ?? "govt_id";
    const merged: ParsedIdData = {
      idType,
      idLabel:
        qrParsed?.idLabel ??
        aiParsed?.idLabel ??
        localParsed?.idLabel ??
        ID_TYPE_LABELS[idType],
      idNumberMasked:
        qrParsed?.idNumberMasked ||
        aiParsed?.idNumberMasked ||
        localParsed?.idNumberMasked ||
        "",
      name: qrParsed?.name || aiParsed?.name || localParsed?.name || "",
      age: qrParsed?.age || aiParsed?.age || localParsed?.age || "",
      gender: qrParsed?.gender || aiParsed?.gender || localParsed?.gender || "",
      phone: qrParsed?.phone || aiParsed?.phone || localParsed?.phone || "",
      address: qrParsed?.address || aiParsed?.address || localParsed?.address || "",
      source: usedVision
        ? "sarvam_vision"
        : qrParsed && (aiParsed || localParsed)
          ? "qr+ocr"
          : qrParsed
            ? "qr"
            : aiParsed
              ? "sarvam_ai"
              : "ocr",
      rawText: effectiveText || qrParsed?.rawText || "",
    };

    return NextResponse.json(merged);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse ID proof" },
      { status: 401 }
    );
  }
}
