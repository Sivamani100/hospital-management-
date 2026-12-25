import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Clinic timezone helpers (Swetha Hospitals operates in IST / Asia/Kolkata).
 * Never rely on UTC `.toISOString().slice(0, 10)` or local server `.setHours(0,0,0,0)`
 * because Vercel serverless functions run in UTC and shift days between 00:00–05:30 IST.
 */
export const CLINIC_TIMEZONE = "Asia/Kolkata";

export function getISTDateStr(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function toISTDateStr(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  return getISTDateStr(d);
}

export function getISTDayOfWeek(date: Date = new Date()): number {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: CLINIC_TIMEZONE,
    weekday: "short",
  }).format(date);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[weekday] ?? date.getDay();
}

export function getISTStartOfDayIso(daysAgo = 0): string {
  const todayIst = getISTDateStr();
  const base = new Date(`${todayIst}T00:00:00+05:30`);
  if (daysAgo !== 0) {
    base.setTime(base.getTime() - daysAgo * 86_400_000);
  }
  return base.toISOString();
}

export function formatINR(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "₹0.00";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatINRStrict(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "₹0.00";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "dd MMM yyyy");
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "dd MMM yyyy, hh:mm a");
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "hh:mm a");
}

export type StaffRole = "admin" | "op_staff" | "lab_tech" | "pharmacist" | "doctor";

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: "Administrator",
  op_staff: "OP Reception",
  lab_tech: "Laboratory",
  pharmacist: "Pharmacy",
  doctor: "Doctor",
};

export const ROLE_HOME: Record<StaffRole, string> = {
  admin: "/admin",
  op_staff: "/op",
  lab_tech: "/lab",
  pharmacist: "/pharmacy",
  doctor: "/doctor",
};

export const GENDER_LABELS: Record<string, string> = {
  M: "Male",
  F: "Female",
  O: "Other",
};

export function normalizeRefQuery(input: string): string {
  return input.trim().replace(/^#/, "");
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
