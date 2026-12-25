export type DetectedIdType =
  | "aadhaar"
  | "voter"
  | "pan"
  | "driving_licence"
  | "abha"
  | "govt_id";

export interface ParsedIdData {
  idType: DetectedIdType;
  idLabel: string;
  idNumberMasked: string;
  name: string;
  age: string;
  gender: "M" | "F" | "O" | "";
  phone: string;
  address: string;
  source: "qr" | "ocr" | "qr+ocr" | "sarvam_ai" | "sarvam_vision";
  rawText: string;
}

export const ID_TYPE_LABELS: Record<DetectedIdType, string> = {
  aadhaar: "Aadhaar Card",
  voter: "Voter ID (EPIC)",
  pan: "PAN Card",
  driving_licence: "Driving Licence",
  abha: "ABHA Health ID",
  govt_id: "Govt ID Card",
};

export function ageFromYearOrDob(dobOrYear: string): string {
  const cleaned = dobOrYear.trim();
  const currentYear = new Date().getFullYear();

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmy = cleaned.match(/^(\d{1,2})[\/\-.\s](\d{1,2})[\/\-.\s](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (year >= 1900 && year <= currentYear && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const now = new Date();
      let age = now.getFullYear() - year;
      if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
        age -= 1;
      }
      if (age >= 0 && age <= 130) return String(age);
    }
  }

  const ymd = cleaned.match(/^(\d{4})[\/\-.\s](\d{1,2})[\/\-.\s](\d{1,2})$/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (year >= 1900 && year <= currentYear && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const now = new Date();
      let age = now.getFullYear() - year;
      if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
        age -= 1;
      }
      if (age >= 0 && age <= 130) return String(age);
    }
  }

  const yr = cleaned.match(/\b(19\d{2}|20[0-2]\d)\b/);
  if (yr) {
    const year = Number(yr[1]);
    const age = currentYear - year;
    if (age >= 0 && age <= 130) return String(age);
  }
  return "";
}

export function normalizeIdGender(val?: string | null): "M" | "F" | "O" | "" {
  if (!val) return "";
  const v = val.trim().toLowerCase();
  if (v === "m" || (/(male|m4le|purush)/i.test(v) && !/(female|fem4le)/i.test(v))) return "M";
  if (v === "f" || /(female|fem4le|mahila|woman)/i.test(v)) return "F";
  if (v === "t" || v === "o" || /(trans|other)/i.test(v)) return "O";
  return "";
}

export function maskAadhaarNumber(rawDigits: string): string {
  const d = rawDigits.replace(/\D/g, "");
  if (d.length === 12) return `XXXX XXXX ${d.slice(8)}`;
  return rawDigits;
}

/**
 * Parses XML QR (`PrintLetterBarcodeData`) or JSON ABHA QR.
 * Numeric Secure Aadhaar v2 QR payloads are decoded server-side via `/api/op/parse-id`.
 */
export function parseIdQrPayload(qrText: string): ParsedIdData | null {
  const raw = qrText.trim();
  if (!raw) return null;

  // 1. Aadhaar XML QR
  if (raw.includes("PrintLetterBarcodeData") || (raw.startsWith("<") && raw.includes("uid="))) {
    const attr = (key: string) => {
      const m = raw.match(new RegExp(`${key}\\s*=\\s*["']([^"']*)["']`, "i"));
      return m ? m[1].trim() : "";
    };
    const uid = attr("uid");
    const name = attr("name");
    const gender = normalizeIdGender(attr("gender"));
    const dob = attr("dob") || attr("yob");
    const addressParts = [
      attr("co"),
      attr("house"),
      attr("street"),
      attr("lm"),
      attr("loc"),
      attr("vtc"),
      attr("subdist"),
      attr("dist"),
      attr("state"),
      attr("pc"),
    ].filter(Boolean);

    if (name || uid) {
      return {
        idType: "aadhaar",
        idLabel: ID_TYPE_LABELS.aadhaar,
        idNumberMasked: uid ? maskAadhaarNumber(uid) : "",
        name,
        age: dob ? ageFromYearOrDob(dob) : "",
        gender,
        phone: "",
        address: addressParts.join(", "),
        source: "qr",
        rawText: raw,
      };
    }
  }

  // 2. ABHA / JSON Health ID QR
  if (raw.startsWith("{") && raw.endsWith("}")) {
    try {
      const obj = JSON.parse(raw) as Record<string, unknown>;
      const name = String(obj.name ?? obj.fullName ?? "").trim();
      const dob = String(obj.dob ?? obj.dateOfBirth ?? obj.yob ?? "").trim();
      const gender = normalizeIdGender(String(obj.gender ?? ""));
      const mobile = String(obj.mobile ?? obj.phone ?? "").replace(/\D/g, "").slice(-10);
      const abhaNo = String(obj.hidn ?? obj.healthIdNumber ?? obj.abha ?? "").trim();
      const address = [
        obj.address,
        obj.district_name,
        obj.distName,
        obj.state_name,
        obj.stateName,
        obj.pincode,
      ]
        .filter((x) => typeof x === "string" && x.trim().length > 0)
        .join(", ");

      if (name || abhaNo) {
        return {
          idType: "abha",
          idLabel: ID_TYPE_LABELS.abha,
          idNumberMasked: abhaNo,
          name,
          age: dob ? ageFromYearOrDob(dob) : "",
          gender,
          phone: mobile.length === 10 ? mobile : "",
          address,
          source: "qr",
          rawText: raw,
        };
      }
    } catch {
      // Fall through
    }
  }

  return null;
}

const BOILERPLATE_PATTERNS = [
  /government\s+of\s+india/i,
  /govt\.?\s+of\s+india/i,
  /unique\s+identification/i,
  /authority\s+of\s+india/i,
  /\baadhaar\b/i,
  /\bmy\s*aadhaar\b/i,
  /\bmera\s*aadhaar\b/i,
  /election\s+commission/i,
  /elector\s+photo/i,
  /identity\s+card/i,
  /income\s+tax/i,
  /permanent\s+account/i,
  /driving\s+licen[cs]e/i,
  /indian\s+union/i,
  /republic\s+of\s+india/i,
  /ayushman/i,
  /\babha\b/i,
  /health\s+id/i,
  /enrol+ment/i,
  /\bvid\b/i,
  /\b(d[o0]b|date\s*of\s*birth|year\s*of\s*birth|yob|gender|sex|m[a4]le|fem[a4]le|address|signature|valid|issued|download|print\s*date)\b/i,
  /\b(father|mother|husband|wife|guardian|parent)\b/i,
  /^(s\/o|w\/o|d\/o|c\/o)\b/i,
];

function cleanCandidateName(line: string): string {
  return line
    .replace(/^(name|elector'?s?\s*name|holder'?s?\s*name)\s*[:\-]\s*/i, "")
    .replace(/[^A-Za-z.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Rejects short garbled regional-script OCR artifacts like "Be a x" or "oo ee" */
function isPlausiblePersonName(rawLine: string): string | null {
  if (BOILERPLATE_PATTERNS.some((rx) => rx.test(rawLine))) return null;
  if (/\d{3,}/.test(rawLine)) return null;

  // Reject lines dominated by symbols/digits (>35% non-letter noise)
  const alphaChars = (rawLine.match(/[A-Za-z]/g) ?? []).length;
  const nonSpaceChars = rawLine.replace(/\s/g, "").length;
  if (nonSpaceChars === 0 || alphaChars / nonSpaceChars < 0.65) return null;

  const cleaned = cleanCandidateName(rawLine);
  if (cleaned.length < 3 || cleaned.length > 55) return null;

  const words = cleaned.split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 6) return null;

  // At least one real word with >= 3 letters, and most words >= 2 letters
  const realWords = words.filter((w) => w.replace(/\./g, "").length >= 3);
  if (realWords.length === 0) return null;

  // Reject obvious random consonants / single-char spam ("a b c d")
  const tinyWords = words.filter((w) => w.replace(/\./g, "").length <= 1);
  if (tinyWords.length > 1 && realWords.length === 1) return null;

  return cleaned;
}

/**
 * Parses OCR text from Indian Govt IDs (Aadhaar, Voter ID, PAN, Driving Licence, ABHA).
 */
export function parseIdOcrText(ocrText: string): ParsedIdData {
  const lines = ocrText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);
  const full = ocrText;

  // 1. Detect card type + ID number
  let idType: DetectedIdType = "govt_id";
  let idNumberMasked = "";

  const aadhaarMatch = full.match(/\b(\d{4}[\s\-]?\d{4}[\s\-]?\d{4})\b/);
  const panMatch = full.match(/\b([A-Z]{5}\d{4}[A-Z])\b/);
  const voterMatch = full.match(/\b([A-Z]{2,3}\/?\d{7,8})\b/);
  const dlMatch = full.match(/\b([A-Z]{2}\d{2}[\s\-]?(?:19|20)\d{2}\d{5,8})\b/);

  if (/aadhaar|unique\s+identification|uidai|enrol+ment/i.test(full) || aadhaarMatch) {
    idType = "aadhaar";
    if (aadhaarMatch) idNumberMasked = maskAadhaarNumber(aadhaarMatch[1]);
  } else if (/income\s+tax|permanent\s+account/i.test(full) || panMatch) {
    idType = "pan";
    if (panMatch) idNumberMasked = panMatch[1];
  } else if (/election|elector|epic/i.test(full) || voterMatch) {
    idType = "voter";
    if (voterMatch) idNumberMasked = voterMatch[1];
  } else if (/driving\s+licen|transport|motor/i.test(full) || dlMatch) {
    idType = "driving_licence";
    if (dlMatch) idNumberMasked = dlMatch[1];
  } else if (/abha|ayushman|health\s+account/i.test(full)) {
    idType = "abha";
  }

  // 2. Extract Gender
  let gender: "M" | "F" | "O" | "" = "";
  if (/\bfem[a4]le\b|\/\s*f\b|\bmahila\b/i.test(full)) gender = "F";
  else if (/\bm[a4]le\b|\/\s*m\b|\bpurush\b/i.test(full)) gender = "M";
  else if (/\btransgender\b/i.test(full)) gender = "O";

  // 3. Extract DOB / Year of Birth / Age (prioritizing explicit DOB over Issue/Download dates)
  let age = "";
  const explicitDob =
    full.match(/(?:d[o0]b|birth|d\.o\.b|born)\s*[:\-]?\s*(\d{1,2}[\/\-.\s]\d{1,2}[\/\-.\s](?:19\d{2}|20[0-2]\d))/i) ??
    full.match(/(?:d[o0]b|birth)\s*[:\-]?\s*((?:19\d{2}|20[0-2]\d))/i);
  if (explicitDob) {
    age = ageFromYearOrDob(explicitDob[1]);
  }
  if (!age) {
    const dobLine = lines.find(
      (l) => !/(issue|download|print|valid)/i.test(l) && /\b\d{1,2}[\/\-.\s]\d{1,2}[\/\-.\s](?:19\d{2}|20[0-2]\d)\b/.test(l)
    );
    const anyDate = dobLine?.match(/\b(\d{1,2}[\/\-.\s]\d{1,2}[\/\-.\s](?:19\d{2}|20[0-2]\d))\b/);
    if (anyDate) age = ageFromYearOrDob(anyDate[1]);
  }
  if (!age) {
    const yobMatch = full.match(/(?:year\s*of\s*birth|yob|birth\s*year)\s*[:\-]?\s*(19\d{2}|20[0-2]\d)/i);
    if (yobMatch) age = ageFromYearOrDob(yobMatch[1]);
  }
  if (!age) {
    const ageMatch = full.match(/\bage\s*[:\-]?\s*(\d{1,3})\b/i);
    if (ageMatch && Number(ageMatch[1]) >= 0 && Number(ageMatch[1]) <= 125) age = ageMatch[1];
  }

  // 4. Extract Phone (10-digit Indian mobile, excluding Aadhaar chunks)
  let phone = "";
  const cleanedForPhone = aadhaarMatch ? full.replace(aadhaarMatch[0], " ") : full;
  const phoneMatch = cleanedForPhone.match(/(?:\+91[\s\-]?)?\b([6-9]\d{9})\b/);
  if (phoneMatch) phone = phoneMatch[1];

  // 5. Extract Name cleanly
  let name = "";

  // Priority A: Explicit "Name :" / "Elector's Name :" label (supporting same-line or next-line value)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(name|elector'?s?\s*name|card\s*holder)\s*[:\-]/i.test(line)) {
      const sameLine = isPlausiblePersonName(line);
      if (sameLine) {
        name = sameLine;
        break;
      }
      if (i + 1 < lines.length) {
        const nextLine = isPlausiblePersonName(lines[i + 1]);
        if (nextLine) {
          name = nextLine;
          break;
        }
      }
    }
  }

  // Priority B: Anchor directly above DOB / YOB / S/O / W/O / D/O (classic Aadhaar/PAN layout)
  if (!name) {
    const dobIdx = lines.findIndex((l) =>
      /\b(d[o0]b|date\s*of\s*birth|year\s*of\s*birth|yob)\b/i.test(l) ||
      (/\b\d{1,2}[\/\-.\s]\d{1,2}[\/\-.\s](?:19\d{2}|20[0-2]\d)\b/.test(l) && !/(issue|download|print)/i.test(l))
    );
    if (dobIdx > 0) {
      for (let back = 1; back <= 3 && dobIdx - back >= 0; back++) {
        const candidate = isPlausiblePersonName(lines[dobIdx - back]);
        if (candidate) {
          name = candidate;
          break;
        }
      }
    }
  }

  // Priority C: PAN card / general fallback — first plausible alphabetic line after header
  if (!name) {
    for (const line of lines) {
      const candidate = isPlausiblePersonName(line);
      if (candidate) {
        name = candidate;
        break;
      }
    }
  }

  // 6. Extract Address (Address / C/O / S/O / W/O / D/O / PIN 6-digit block)
  let address = "";
  const addrStartIdx = lines.findIndex((l) =>
    /^(address|addr|c\/o|s\/o|w\/o|d\/o|h\.?\s*no|house|plot|flat|door)/i.test(l)
  );
  if (addrStartIdx >= 0) {
    const slice = lines
      .slice(addrStartIdx, addrStartIdx + 6)
      .map((l) => l.replace(/^address\s*[:\-]?\s*/i, "").trim())
      .filter(
        (l) =>
          l.length > 2 &&
          !/^(aadhaar|uidai|male|female|dob|help@|www\.)/i.test(l) &&
          !/^\d{4}\s?\d{4}\s?\d{4}$/.test(l)
      );
    address = slice.join(", ");
  } else {
    const pinIdx = lines.findIndex((l) => /\b[1-9]\d{5}\b/.test(l));
    if (pinIdx >= 0) {
      const start = Math.max(0, pinIdx - 3);
      address = lines
        .slice(start, pinIdx + 1)
        .filter((l) => !BOILERPLATE_PATTERNS.some((rx) => rx.test(l)))
        .join(", ");
    }
  }

  return {
    idType,
    idLabel: ID_TYPE_LABELS[idType],
    idNumberMasked,
    name,
    age,
    gender,
    phone,
    address: address.slice(0, 240),
    source: "ocr",
    rawText: ocrText,
  };
}
