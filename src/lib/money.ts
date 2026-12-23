/**
 * Integer-paise money utilities (zero floating-point rounding drift).
 * Use paise for all new scalable DB tables; rupee helpers bridge current numeric(10,2) columns.
 */
export function rupeesToPaise(rupees: number | string | null | undefined): number {
  const n = Number(rupees ?? 0);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function paiseToRupees(paise: number | null | undefined): number {
  return Number(paise ?? 0) / 100;
}

export function formatPaiseINR(paise: number | null | undefined): string {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatPaiseStrict(paise: number | null | undefined): string {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}
