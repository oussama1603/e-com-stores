// Dates are formatted in UTC so the server render and the browser always agree
// (a different time zone would otherwise cause a hydration mismatch).
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

const integerFormatter = new Intl.NumberFormat('en-US');

export function formatNumber(value: number): string {
  return integerFormatter.format(value);
}

export function formatMoney(value: number, currency: string, locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
}

/** "1 product" / "3 products". */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : pluralForm}`;
}
