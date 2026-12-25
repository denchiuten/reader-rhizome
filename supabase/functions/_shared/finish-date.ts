const SINGAPORE_OFFSET = 8 * 60 * 60 * 1000;

/**
 * The calendar date (YYYY-MM-DD) a book was finished, in Singapore.
 * Readwise often stores midnight in Singapore as 16:00 UTC the day before, so the UTC date is a day early.
 */
export function finishDate(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time + SINGAPORE_OFFSET).toISOString().slice(0, 10);
}
