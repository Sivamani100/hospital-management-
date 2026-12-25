import type { LabResultEntry, LabResultFlag } from "@/types/hospital";

export interface ParsedLabSlipOutput {
  results: LabResultEntry[];
  clinicalSummary: string;
  isCritical: boolean;
  detectedTitle: string;
}

interface KnownParamSpec {
  aliases: RegExp[];
  canonical: string;
  defaultUnit: string;
  refRange: string;
  low?: number;
  high?: number;
  criticalLow?: number;
  criticalHigh?: number;
}

const KNOWN_PARAMS: KnownParamSpec[] = [
  {
    aliases: [/\b(hb|hgb|ha?emoglobin)\b/i],
    canonical: "Hemoglobin (Hb)",
    defaultUnit: "g/dL",
    refRange: "12.0 - 16.0",
    low: 12.0,
    high: 16.0,
    criticalLow: 7.0,
    criticalHigh: 20.0,
  },
  {
    aliases: [/\b(wbc|tlc|total\s*leukocyte\s*count|total\s*wbc)\b/i],
    canonical: "Total WBC Count (TLC)",
    defaultUnit: "cells/cu.mm",
    refRange: "4,000 - 11,000",
    low: 4000,
    high: 11000,
    criticalLow: 2000,
    criticalHigh: 30000,
  },
  {
    aliases: [/\b(rbc|red\s*blood\s*cell)\b/i],
    canonical: "RBC Count",
    defaultUnit: "million/uL",
    refRange: "4.2 - 5.9",
    low: 4.2,
    high: 5.9,
  },
  {
    aliases: [/\b(platelet|plt|platelets)\b/i],
    canonical: "Platelet Count",
    defaultUnit: "/uL",
    refRange: "1,50,000 - 4,50,000",
    low: 150000,
    high: 450000,
    criticalLow: 50000,
    criticalHigh: 900000,
  },
  {
    aliases: [/\b(pcv|hct|h[ae]matocrit|packed\s*cell)\b/i],
    canonical: "PCV / Hematocrit",
    defaultUnit: "%",
    refRange: "36 - 48",
    low: 36,
    high: 48,
  },
  {
    aliases: [/\b(fbs|fasting\s*(blood\s*)?(glucose|sugar))\b/i],
    canonical: "Fasting Blood Sugar (FBS)",
    defaultUnit: "mg/dL",
    refRange: "70 - 100",
    low: 70,
    high: 100,
    criticalLow: 50,
    criticalHigh: 350,
  },
  {
    aliases: [/\b(ppbs|post\s*prandial|pp\s*sugar)\b/i],
    canonical: "Post Prandial Sugar (PPBS)",
    defaultUnit: "mg/dL",
    refRange: "< 140",
    low: 70,
    high: 140,
    criticalHigh: 400,
  },
  {
    aliases: [/\b(rbs|random\s*(blood\s*)?(glucose|sugar)|blood\s*glucose|blood\s*sugar|glucose)\b/i],
    canonical: "Random Blood Sugar (RBS)",
    defaultUnit: "mg/dL",
    refRange: "70 - 140",
    low: 70,
    high: 140,
    criticalLow: 50,
    criticalHigh: 400,
  },
  {
    aliases: [/\b(hba1c|glycated\s*h[ae]moglobin)\b/i],
    canonical: "HbA1c",
    defaultUnit: "%",
    refRange: "4.0 - 5.6",
    low: 4.0,
    high: 5.6,
    criticalHigh: 10.0,
  },
  {
    aliases: [/\b(creatinine|s\.?\s*creatinine|serum\s*creatinine)\b/i],
    canonical: "Serum Creatinine",
    defaultUnit: "mg/dL",
    refRange: "0.6 - 1.3",
    low: 0.6,
    high: 1.3,
    criticalHigh: 4.0,
  },
  {
    aliases: [/\b(urea|blood\s*urea|bun)\b/i],
    canonical: "Blood Urea",
    defaultUnit: "mg/dL",
    refRange: "15 - 40",
    low: 15,
    high: 40,
    criticalHigh: 100,
  },
  {
    aliases: [/\b(uric\s*acid)\b/i],
    canonical: "Serum Uric Acid",
    defaultUnit: "mg/dL",
    refRange: "3.5 - 7.2",
    low: 3.5,
    high: 7.2,
  },
  {
    aliases: [/\b(total\s*bilirubin|t\.?\s*bil|bilirubin\s*total)\b/i],
    canonical: "Total Bilirubin",
    defaultUnit: "mg/dL",
    refRange: "0.2 - 1.2",
    low: 0.2,
    high: 1.2,
    criticalHigh: 5.0,
  },
  {
    aliases: [/\b(sgot|ast)\b/i],
    canonical: "SGOT (AST)",
    defaultUnit: "U/L",
    refRange: "5 - 40",
    low: 5,
    high: 40,
    criticalHigh: 250,
  },
  {
    aliases: [/\b(sgpt|alt)\b/i],
    canonical: "SGPT (ALT)",
    defaultUnit: "U/L",
    refRange: "5 - 45",
    low: 5,
    high: 45,
    criticalHigh: 250,
  },
  {
    aliases: [/\b(tsh|thyroid\s*stimulating)\b/i],
    canonical: "TSH",
    defaultUnit: "uIU/mL",
    refRange: "0.4 - 4.5",
    low: 0.4,
    high: 4.5,
  },
  {
    aliases: [/\b(total\s*cholesterol|cholesterol)\b/i],
    canonical: "Total Cholesterol",
    defaultUnit: "mg/dL",
    refRange: "< 200",
    high: 200,
  },
  {
    aliases: [/\b(triglycerides?|tg)\b/i],
    canonical: "Triglycerides",
    defaultUnit: "mg/dL",
    refRange: "< 150",
    high: 150,
  },
  {
    aliases: [/\b(sodium|na\+?)\b/i],
    canonical: "Serum Sodium (Na+)",
    defaultUnit: "mEq/L",
    refRange: "135 - 145",
    low: 135,
    high: 145,
    criticalLow: 120,
    criticalHigh: 160,
  },
  {
    aliases: [/\b(potassium|k\+?)\b/i],
    canonical: "Serum Potassium (K+)",
    defaultUnit: "mEq/L",
    refRange: "3.5 - 5.1",
    low: 3.5,
    high: 5.1,
    criticalLow: 2.5,
    criticalHigh: 6.5,
  },
  {
    aliases: [/\b(crp|c[-\s]*reactive\s*protein)\b/i],
    canonical: "C-Reactive Protein (CRP)",
    defaultUnit: "mg/L",
    refRange: "< 6.0",
    high: 6.0,
    criticalHigh: 80,
  },
  {
    aliases: [/\b(esr)\b/i],
    canonical: "ESR",
    defaultUnit: "mm/hr",
    refRange: "0 - 20",
    low: 0,
    high: 20,
  },
  {
    aliases: [/\b(pus\s*cells?)\b/i],
    canonical: "Urine Pus Cells",
    defaultUnit: "/hpf",
    refRange: "0 - 5",
    low: 0,
    high: 5,
  },
  {
    aliases: [/\b(urine\s*sugar|urine\s*glucose)\b/i],
    canonical: "Urine Sugar",
    defaultUnit: "",
    refRange: "Nil / Absent",
  },
  {
    aliases: [/\b(urine\s*albumin|urine\s*protein)\b/i],
    canonical: "Urine Albumin / Protein",
    defaultUnit: "",
    refRange: "Nil / Absent",
  },
  {
    aliases: [/\b(specific\s*gravity|sp\.?\s*gr)\b/i],
    canonical: "Specific Gravity",
    defaultUnit: "",
    refRange: "1.005 - 1.030",
    low: 1.005,
    high: 1.03,
  },
  {
    aliases: [/\b(ph)\b/i],
    canonical: "Urine pH",
    defaultUnit: "",
    refRange: "5.0 - 8.0",
    low: 5.0,
    high: 8.0,
  },
];

const IGNORE_LINE_RE =
  /^(patient|ref\.?\s*no|mr\s*no|date|time|doctor|dr\.|hospital|swetha|address|phone|page|age|sex|gender|printed|verified|signature|technician|pathologist|sample|report|test\s+name|parameter|result|unit|reference|normal\s+range)/i;

const UNIT_RE =
  /(mg\/dL|g\/dL|gm\/dL|mEq\/L|mmol\/L|uIU\/mL|mIU\/L|U\/L|IU\/L|million\/uL|cells\/cu\.?mm|\/cu\.?mm|\/cmm|\/uL|\/hpf|mm\/hr|%|fL|pg|sec|seconds|ng\/mL|pg\/mL|mg\/L)/i;

function evaluateFlag(
  numericVal: number | null,
  explicitMarker: string,
  spec: KnownParamSpec | undefined,
  rawRange: string
): LabResultFlag {
  const marker = explicitMarker.toUpperCase();
  if (marker.includes("CRIT") || marker === "HH" || marker === "LL") return "critical";
  if (numericVal !== null && spec) {
    if (spec.criticalLow !== undefined && numericVal <= spec.criticalLow) return "critical";
    if (spec.criticalHigh !== undefined && numericVal >= spec.criticalHigh) return "critical";
    if (spec.low !== undefined && numericVal < spec.low) return "low";
    if (spec.high !== undefined && numericVal > spec.high) return "high";
  }
  if (numericVal !== null && rawRange) {
    const rangeMatch = rawRange.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/i);
    if (rangeMatch) {
      const lo = Number(rangeMatch[1]);
      const hi = Number(rangeMatch[2]);
      if (Number.isFinite(lo) && Number.isFinite(hi)) {
        if (numericVal < lo) return "low";
        if (numericVal > hi) return "high";
      }
    }
  }
  if (marker === "H" || marker === "HIGH") return "high";
  if (marker === "L" || marker === "LOW") return "low";
  return "normal";
}

function parseLineToEntry(line: string): LabResultEntry | null {
  const cleaned = line.replace(/\s+/g, " ").trim();
  if (cleaned.length < 4 || IGNORE_LINE_RE.test(cleaned)) return null;

  // Match pattern: <Parameter Name> [: -]? <Value> [Unit] [(Range)|Range] [H/L]
  const sepMatch = cleaned.match(
    /^([A-Za-z][A-Za-z0-9\s/().+&-]{1,42}?)\s*(?::|-|=|\s{1,})\s*(Positive|Negative|Reactive|Non[-\s]?Reactive|Nil|Trace|Absent|Present|Normal|Abnormal|\d+(?:,\d+)*(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?\s*\+?)\s*(.*)$/i
  );
  if (!sepMatch) return null;

  const rawParam = sepMatch[1].replace(/[:\-=\s]+$/, "").trim();
  const rawValue = sepMatch[2].trim();
  const tail = sepMatch[3]?.trim() ?? "";

  if (!rawParam || IGNORE_LINE_RE.test(rawParam)) return null;
  if (/^\d+$/.test(rawParam)) return null;

  const matchedSpec = KNOWN_PARAMS.find((sp) =>
    sp.aliases.some((re) => re.test(rawParam))
  );

  const unitMatch = tail.match(UNIT_RE);
  const unit = unitMatch ? unitMatch[1] : matchedSpec?.defaultUnit ?? "";

  // Extract explicit reference range in brackets or trailing numbers like 12-16 or <140
  let refRange = "";
  const bracketRef = tail.match(/\(([^)]+)\)/);
  if (bracketRef && /\d|nil|neg|normal/i.test(bracketRef[1])) {
    refRange = bracketRef[1].trim();
  } else {
    const inlineRef = tail.match(/(?:ref[:\s]*)?(<\s*\d+(?:\.\d+)?|>\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*[-–]\s*\d+(?:\.\d+)?)/i);
    if (inlineRef) refRange = inlineRef[1].trim();
  }
  if (!refRange && matchedSpec) {
    refRange = matchedSpec.refRange;
  }

  const markerMatch = tail.match(/\b(HH|LL|HIGH|LOW|CRIT(?:ICAL)?|H|L)\b/i);
  const explicitMarker = markerMatch ? markerMatch[1] : "";

  const normalizedNumStr = rawValue.replace(/,/g, "");
  const numericVal = /^\d+(?:\.\d+)?$/.test(normalizedNumStr)
    ? Number(normalizedNumStr)
    : null;

  let flag = evaluateFlag(numericVal, explicitMarker, matchedSpec, refRange);
  if (/^(positive|reactive|abnormal|present|\+\+\+?)$/i.test(rawValue)) {
    flag = "high";
  }

  return {
    parameter: matchedSpec ? matchedSpec.canonical : rawParam,
    value: rawValue,
    unit,
    reference_range: refRange,
    flag,
  };
}

export function parseLabSlipText(
  rawText: string,
  orderedTests: { code?: string; name?: string }[] = []
): ParsedLabSlipOutput {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: LabResultEntry[] = [];
  const seenParams = new Set<string>();
  const impressionLines: string[] = [];

  for (const line of lines) {
    if (/^(impression|remarks?|note|conclusion|comment|summary)\s*[:\-]/i.test(line)) {
      const cleaned = line.replace(/^(impression|remarks?|note|conclusion|comment|summary)\s*[:\-]\s*/i, "").trim();
      if (cleaned) impressionLines.push(cleaned);
      continue;
    }

    const entry = parseLineToEntry(line);
    if (!entry) continue;

    const dedupeKey = entry.parameter.toLowerCase();
    if (seenParams.has(dedupeKey)) continue;
    seenParams.add(dedupeKey);
    results.push(entry);
  }

  const abnormalCount = results.filter((r) => r.flag !== "normal").length;
  const critical = results.some((r) => r.flag === "critical");

  let clinicalSummary = impressionLines.join(" ").trim();
  if (!clinicalSummary && results.length > 0) {
    if (critical) {
      clinicalSummary = `Critical value flagged on ${results
        .filter((r) => r.flag === "critical")
        .map((r) => `${r.parameter} (${r.value}${r.unit ? ` ${r.unit}` : ""})`)
        .join(", ")}. Immediate physician review advised.`;
    } else if (abnormalCount > 0) {
      clinicalSummary = `${abnormalCount} parameter${abnormalCount > 1 ? "s" : ""} outside reference range. Correlate clinically.`;
    } else {
      clinicalSummary = "All scanned diagnostic parameters are within normal reference limits.";
    }
  }

  const defaultTitle =
    orderedTests.length === 1 && orderedTests[0]?.name
      ? `${orderedTests[0].code ? `${orderedTests[0].code} — ` : ""}${orderedTests[0].name}`
      : orderedTests.length > 1
        ? `Diagnostic Lab Report (${orderedTests.map((t) => t.code || t.name).filter(Boolean).slice(0, 3).join(", ")})`
        : "Diagnostic Lab Report";

  return {
    results,
    clinicalSummary,
    isCritical: critical,
    detectedTitle: defaultTitle,
  };
}
