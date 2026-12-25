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
  source: "qr" | "ocr" | "qr+ocr";
  rawText: string;
}

const ID_TYPE_LABELS: Record<DetectedIdType, string> = {
  aadhaar: "Aadhaar Card",
  voter: "Voter ID (EPIC)",
  pan: "PAN Card",
  driving_licence: "Driving Licence",
  abha: "ABHA Health ID",
  govt_id: "Govt ID Card",
};

function ageFromYearOrDob(dobOrYear: string): string {
  const cleaned = dobOrYear.trim();
  const currentYear = new Date().getFullYear();

  // DD/MM/YYYY or DD-MM-YYYY or YYYY-MM-DD
  const dmy = cleaned.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (year >= 1900 && year <= currentYear) {
      const now = new Date();
      let age = now.getFullYear() - year;
      if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
        age -= 1;
      }
      if (age >= 0 && age <= 130) return String(age);
    }
  }

  const ymd = cleaned.match(/^(\d{4})[\/\-](\d{2})[\/\-](\d{2})$/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (year >= 1900 && year <= currentYear) {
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

function normalizeGender(val?: string | null): "M" | "F" | "O" | "" {
  if (!val) return "";
  const v = val.trim().toLowerCase();
  if (v === "m" || v.includes("male") && !v.includes("female")) return "M";
  if (v === "f" || v.includes("female")) return "F";
  if (v === "t" || v === "o" || v.includes("trans") || v.includes("other")) return "O";
  return "";
}

function maskAadhaar(rawDigits: string): string {
  const d = rawDigits.replace(/\D/g, "");
  if (d.length === 12) return `XXXX XXXX ${d.slice(8)}`;
  return rawDigits;
}

/**
 * Parses QR string from Aadhaar XML PrintLetterBarcodeData or ABHA JSON QR.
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
    const gender = normalizeGender(attr("gender"));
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
        idNumberMasked: uid ? maskAadhaar(uid) : "",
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
      const gender = normalizeGender(String(obj.gender ?? ""));
      const mobile = String(obj.mobile ?? obj.phone ?? "").replace(/\D/g, "").slice(-10);
      const abhaNo = String(obj.hidn ?? obj.healthIdNumber ?? obj.abha ?? "").trim();
      const address = [obj.address, obj.district_name, obj.distName, obj.state_name, obj.stateName, obj.pincode]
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
  /unique\s+identification/i,
  /authority\s+of\s+india/i,
  /aadhaar/i,
  /my\s*aadhaar/i,
  /election\s+commission/i,
  /elector\s+photo/i,
  /identity\s+card/i,
  /income\s+tax/i,
  /permanent\s+account/i,
  /driving\s+licen[cs]e/i,
  /indian\s+union/i,
  /republic\s+of\s+india/i,
  /ayushman/i,
  /abha/i,
  /health\s+id/i,
  /\b(dob|date\s*of\s*birth|year\s*of\s*birth|yob|gender|male|female|address|signature|valid|issued|download)\b/i,
  /\b(father|mother|husband|wife)\b/i,
  /^(s\/o|w\/o|d\/o|c\/o)\b/i,
];

function cleanCandidateName(line: string): string {
  return line
    .replace(/^(name|elector'?s?\s*name)\s*[:\-]\s*/i, "")
    .replace(/[^A-Za-z.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
  const voterMatch = full.match(/\b([A-Z]{3}\d{7})\b/);
  const dlMatch = full.match(/\b([A-Z]{2}\d{2}[\s\-]?\d{4,11})\b/);

  if (/aadhaar|unique\s+identification|uidai|enrolment/i.test(full) || aadhaarMatch) {
    idType = "aadhaar";
    if (aadhaarMatch) idNumberMasked = maskAadhaar(aadhaarMatch[1]);
  } else if (/election|elector|epic/i.test(full) || voterMatch) {
    idType = "voter";
    if (voterMatch) idNumberMasked = voterMatch[1];
  } else if (/income\s+tax|permanent\s+account/i.test(full) || panMatch) {
    idType = "pan";
    if (panMatch) idNumberMasked = panMatch[1];
  } else if (/driving\s+licen|transport|motor/i.test(full) || dlMatch) {
    idType = "driving_licence";
    if (dlMatch) idNumberMasked = dlMatch[1];
  } else if (/abha|ayushman|health\s+account/i.test(full)) {
    idType = "abha";
  }

  // 2. Extract Gender
  let gender: "M" | "F" | "O" | "" = "";
  if (/\bfemale\b|\/\s*f\b|\bmahila\b/i.test(full)) gender = "F";
  else if (/\bmale\b|\/\s*m\b|\bpurush\b/i.test(full)) gender = "M";
  else if (/\btransgender\b/i.test(full)) gender = "O";

  // 3. Extract DOB / Year of Birth / Age
  let age = "";
  const dobMatch =
    full.match(/(?:dob|birth|d\.o\.b)[:\s\-]*(\d{2}[\/\-]\d{2}[\/\-]\d{4})/i) ??
    full.match(/\b(\d{2}[\/\-]\d{2}[\/\-](?:19\d{2}|20[0-2]\d))\b/);
  if (dobMatch) {
    age = ageFromYearOrDob(dobMatch[1]);
  }
  if (!age) {
    const yobMatch = full.match(/(?:year\s*of\s*birth|yob|birth\s*year)[:\s\-]*(19\d{2}|20[0-2]\d)/i);
    if (yobMatch) age = ageFromYearOrDob(yobMatch[1]);
  }
  if (!age) {
    const ageMatch = full.match(/\bage[:\s\-]*(\d{1,3})\b/i);
    if (ageMatch && Number(ageMatch[1]) <= 125) age = ageMatch[1];
  }

  // 4. Extract Phone (10-digit Indian mobile, avoiding Aadhaar chunks)
  let phone = "";
  const cleanedForPhone = aadhaarMatch ? full.replace(aadhaarMatch[0], " ") : full;
  const phoneMatch = cleanedForPhone.match(/(?:\+91[\s\-]?)?\b([6-9]\d{9})\b/);
  if (phoneMatch) phone = phoneMatch[1];

  // 5. Extract Name
  let name = "";
  // Explicit "Name:" label first
  for (const line of lines) {
    if (/^(name|elector'?s?\s*name)\s*[:\-]/i.test(line)) {
      const candidate = cleanCandidateName(line);
      if (candidate.length >= 3 && !BOILERPLATE_PATTERNS.some((rx) => rx.test(candidate))) {
        name = candidate;
        break;
      }
    }
  }
  // Heuristic: clean alphabetic line (2-4 words) not matching boilerplate and before DOB/Relation
  if (!name) {
    for (const line of lines) {
      if (BOILERPLATE_PATTERNS.some((rx) => rx.test(line))) continue;
      if (/\d{4}/.test(line)) continue;
      const cleaned = cleanCandidateName(line);
      const words = cleaned.split(" ").filter((w) => w.length >= 2);
      if (words.length >= 1 && words.length <= 5 && cleaned.length >= 3 && cleaned.length <= 55) {
        name = cleaned;
        break;
      }
    }
  }

  // 6. Extract Address (Address / S/O / W/O / D/O / PIN 6-digit block)
  let address = "";
  const addrStartIdx = lines.findIndex((l) =>
    /^(address|addr|s\/o|w\/o|d\/o|c\/o|h\.?\s*no|house|plot)/i.test(l)
  );
  if (addrStartIdx >= 0) {
    const slice = lines
      .slice(addrStartIdx, addrStartIdx + 5)
      .map((l) => l.replace(/^address\s*[:\-]?\s*/i, "").trim())
      .filter((l) => l.length > 2 && !/^(aadhaar|uidai|male|female|dob)/i.test(l));
    address = slice.join(", ");
  } else {
    const pinIdx = lines.findIndex((l) => /\b[1-9]\d{5}\b/.test(l));
    if (pinIdx >= 0) {
      const start = Math.max(0, pinIdx - 2);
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
    address: address.slice(0, 220),
    source: "ocr",
    rawText: ocrText,
  };
}
