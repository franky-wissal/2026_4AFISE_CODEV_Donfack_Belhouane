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
