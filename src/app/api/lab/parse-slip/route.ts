import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { parseLabSlipText } from "@/lib/lab-slip-parser";
import type { LabResultEntry, LabResultFlag } from "@/types/hospital";

const requestSchema = z.object({
  ocrText: z.string().max(30000).default(""),
  orderedTests: z
    .array(
      z.object({
        code: z.string().max(40).optional(),
        name: z.string().max(160).optional(),
      })
    )
    .max(40)
    .default([]),
});

function sanitizeAiResults(raw: unknown): LabResultEntry[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: LabResultEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const parameter = String(obj.parameter ?? "").trim();
    const value = String(obj.value ?? "").trim();
    if (!parameter || !value) continue;
    const rawFlag = String(obj.flag ?? "normal").toLowerCase();
    const flag: LabResultFlag =
      rawFlag === "high" || rawFlag === "low" || rawFlag === "critical"
        ? rawFlag
        : "normal";
    cleaned.push({
      parameter: parameter.slice(0, 120),
      value: value.slice(0, 80),
      unit: String(obj.unit ?? "").trim().slice(0, 40),
      reference_range: String(obj.reference_range ?? "").trim().slice(0, 80),
      flag,
    });
  }
  return cleaned;
}

export async function POST(req: Request) {
  try {
    await requireStaff(["lab_tech", "admin"]);

    const body = await req.json();
    const parsedInput = requestSchema.safeParse(body);
    if (!parsedInput.success) {
      return NextResponse.json(
        { error: "Invalid slip scan payload" },
        { status: 400 }
      );
    }

    const { ocrText, orderedTests } = parsedInput.data;
    const deterministic = parseLabSlipText(ocrText, orderedTests);

    const apiKey = process.env.SARVAM_API_KEY?.trim();
    if (!apiKey || ocrText.trim().length < 8) {
      return NextResponse.json({
        ...deterministic,
        source: "ocr_local",
      });
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 9000);

      const testContext = orderedTests
        .map((t) => `${t.code ?? ""} ${t.name ?? ""}`.trim())
        .filter(Boolean)
        .join(", ");

      const prompt = [
        "Extract diagnostic laboratory test parameters from the OCR text of a hospital lab/diagnosis slip.",
        testContext ? `Expected ordered tests: ${testContext}` : "",
        "Return ONLY valid JSON matching this exact shape (no markdown fences):",
        '{"results":[{"parameter":"string","value":"string","unit":"string","reference_range":"string","flag":"normal|high|low|critical"}],"clinicalSummary":"string","isCritical":boolean,"detectedTitle":"string"}',
        "Rules: ignore hospital header, patient name/phone, and page numbers. Keep numbers exact. Infer unit/reference_range only when standard and clear.",
        "",
        "OCR TEXT:",
        ocrText.slice(0, 12000),
      ]
        .filter(Boolean)
        .join("\n");

      const sarvamRes = await fetch("https://api.sarvam.ai/v2/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": apiKey,
        },
        body: JSON.stringify({
          model: "sarvam-105b",
          temperature: 0.1,
          max_tokens: 1400,
          messages: [
            {
              role: "system",
              content:
                "You are a clinical laboratory data parser. Always output strict valid JSON only.",
            },
            { role: "user", content: prompt },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (sarvamRes.ok) {
        const sarvamJson = (await sarvamRes.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const rawContent = sarvamJson?.choices?.[0]?.message?.content ?? "";
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const obj = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
          const aiResults = sanitizeAiResults(obj.results);
          if (aiResults.length > 0) {
            const isCritical =
              Boolean(obj.isCritical) ||
              aiResults.some((r) => r.flag === "critical");
            return NextResponse.json({
              results: aiResults,
              clinicalSummary:
                String(obj.clinicalSummary ?? "").trim() ||
                deterministic.clinicalSummary,
              isCritical,
              detectedTitle:
                String(obj.detectedTitle ?? "").trim() ||
                deterministic.detectedTitle,
              source: "ocr_sarvam",
            });
          }
        }
      }
    } catch {
      // Fallback transparently to deterministic clinical parser
    }

    return NextResponse.json({
      ...deterministic,
      source: "ocr_local",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unauthorized or server error" },
      { status: 401 }
    );
  }
}
