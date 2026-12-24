export const DAYS_OF_WEEK = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export const EXPENSE_CATEGORIES = [
  { value: "salaries", label: "Staff Salaries & Advances" },
  { value: "utilities", label: "Electricity / Water / Internet" },
  { value: "lab_reagents", label: "Lab Reagents & Kits" },
  { value: "pharmacy_purchase", label: "Pharmacy Stock Purchase" },
  { value: "rent", label: "Rent & Lease" },
  { value: "maintenance", label: "Equipment Maintenance" },
  { value: "consumables", label: "Hospital Consumables" },
  { value: "other", label: "Other Expense" },
] as const;

export const MEDICINE_FORMS = [
  "TAB",
  "SYR",
  "CAP",
  "INJ",
  "OINT",
  "DROP",
  "POWDER",
  "GEL",
  "INH",
  "OTHER",
] as const;

export const WARD_TYPES = [
  { value: "general", label: "General Ward" },
  { value: "semi_private", label: "Semi-Private" },
  { value: "private", label: "Private Room" },
  { value: "icu", label: "ICU" },
  { value: "emergency", label: "Emergency" },
] as const;

export const BED_STATUS_LABELS: Record<string, string> = {
  available: "Available",
  occupied: "Occupied",
  cleaning: "Cleaning",
  maintenance: "Maintenance",
};

export function calcBmi(weightKg?: number | null, heightCm?: number | null): string | null {
  if (!weightKg || !heightCm || heightCm <= 0) return null;
  const hM = heightCm / 100;
  return (weightKg / (hM * hM)).toFixed(1);
}

function parseIstMidnightMs(dateStr: string): number {
  const clean = dateStr.slice(0, 10);
  const ms = Date.parse(`${clean}T00:00:00+05:30`);
  return Number.isNaN(ms) ? Date.parse(dateStr) : ms;
}

function getTodayIstMidnightMs(): number {
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return Date.parse(`${todayStr}T00:00:00+05:30`);
}

export function isExpiringSoon(expiryDate?: string | null, days = 90): boolean {
  if (!expiryDate) return false;
  const todayMs = getTodayIstMidnightMs();
  const expMs = parseIstMidnightMs(expiryDate);
  if (Number.isNaN(expMs)) return false;
  const diffDays = (expMs - todayMs) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function isExpired(expiryDate?: string | null): boolean {
  if (!expiryDate) return false;
  const todayMs = getTodayIstMidnightMs();
  const expMs = parseIstMidnightMs(expiryDate);
  if (Number.isNaN(expMs)) return false;
  return expMs < todayMs;
}
