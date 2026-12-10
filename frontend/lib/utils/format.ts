/**
 * French formatting helpers.
 * Money is exchanged with the API as integer cents (docs/api-contracts.md §1):
 * amounts are never manipulated as floating-point euros.
 */

const LOCALE = "fr-FR";

/** Formats integer cents, e.g. 150000 -> "1 500,00 €". */
export function formatMoneyFromCents(cents: number, currency = "EUR"): string {
  if (!Number.isInteger(cents)) {
    throw new RangeError(`Montant en centimes attendu (entier), reçu : ${cents}`);
  }
  return new Intl.NumberFormat(LOCALE, { style: "currency", currency }).format(cents / 100);
}

/** Formats a 0–100 score as a percentage, e.g. 78 -> "78 %". */
export function formatPercent(value: number): string {
  return new Intl.NumberFormat(LOCALE, { style: "percent", maximumFractionDigits: 0 }).format(
    value / 100,
  );
}

/** Formats an ISO 8601 date string, e.g. "2026-12-06T10:00:00Z" -> "6 déc. 2026". */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Date ISO 8601 invalide : "${iso}"`);
  }
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

// ---------------------------------------------------------------------------
// Dashboard formatters — rounding variants used by the game screens.
// ---------------------------------------------------------------------------

const euroFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const euroPreciseFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dayFormatter = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" });
const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, { weekday: "short" });

/** 120_00 → "120 €" (rounded), used for rates and totals in cards. */
export function formatEuros(cents: number): string {
  return euroFormatter.format(cents / 100);
}

/** 486_50 → "486,50 €" (exact), used for transactions and invoices. */
export function formatEurosExact(cents: number): string {
  return euroPreciseFormatter.format(cents / 100);
}

/** Signs the amount: "+486,50 €" / "−145,00 €". */
export function formatSignedEuros(cents: number): string {
  const sign = cents < 0 ? "−" : "+";
  return `${sign}${formatEurosExact(Math.abs(cents))}`;
}

/** "2026-12-10" → "10 déc." */
export function formatDay(isoDate: string): string {
  return dayFormatter.format(new Date(`${isoDate}T12:00:00`));
}

/** "2026-12-10" → "mer." */
export function formatWeekday(isoDate: string): string {
  return weekdayFormatter.format(new Date(`${isoDate}T12:00:00`));
}

/** "2026-12-10T07:40:00" → "07:40" */
export function formatTime(isoDateTime: string): string {
  return isoDateTime.slice(11, 16);
}

/** "07:00 – 15:00" stays as-is; this just centralises the label. */
export function formatShift(shift: string): string {
  return shift;
}

/** Today's date in French, e.g. "mercredi 10 décembre 2026". */
export function formatLongDate(isoDate: string = new Date().toISOString().slice(0, 10)): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${isoDate}T12:00:00`));
}
