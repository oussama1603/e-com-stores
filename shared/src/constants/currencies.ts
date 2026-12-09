/**
 * Currencies a new store can be priced in, with the starting prices of its two
 * shipping methods (roughly 5 and 12 US dollars, rounded to amounts that look
 * natural in each currency). Owners can change both later in settings.
 */
export const CURRENCIES = [
  { code: 'USD', name: 'US dollar', shipping: { standard: 4.99, express: 12.99 } },
  { code: 'EUR', name: 'Euro', shipping: { standard: 4.99, express: 12.99 } },
  // Offered to Portuguese stores, next to the euro.
  { code: 'BRL', name: 'Brazilian real', shipping: { standard: 24.9, express: 59.9 } },
  // Arab currencies, offered to Arabic stores.
  { code: 'SAR', name: 'Saudi riyal', shipping: { standard: 20, express: 45 } },
  { code: 'AED', name: 'UAE dirham', shipping: { standard: 20, express: 45 } },
  { code: 'KWD', name: 'Kuwaiti dinar', shipping: { standard: 1.5, express: 4 } },
  { code: 'QAR', name: 'Qatari riyal', shipping: { standard: 20, express: 45 } },
  { code: 'BHD', name: 'Bahraini dinar', shipping: { standard: 2, express: 4.5 } },
  { code: 'OMR', name: 'Omani rial', shipping: { standard: 2, express: 4.5 } },
  { code: 'JOD', name: 'Jordanian dinar', shipping: { standard: 3.5, express: 8.5 } },
  { code: 'IQD', name: 'Iraqi dinar', shipping: { standard: 5000, express: 12000 } },
  { code: 'EGP', name: 'Egyptian pound', shipping: { standard: 100, express: 250 } },
  { code: 'LYD', name: 'Libyan dinar', shipping: { standard: 25, express: 60 } },
  { code: 'TND', name: 'Tunisian dinar', shipping: { standard: 8, express: 20 } },
  { code: 'DZD', name: 'Algerian dinar', shipping: { standard: 600, express: 1200 } },
  { code: 'MAD', name: 'Moroccan dirham', shipping: { standard: 40, express: 100 } },
] as const;

export type CurrencyInfo = (typeof CURRENCIES)[number];
export type CurrencyCode = CurrencyInfo['code'];

/** Arab currencies, in the order the Arabic store builder lists them. */
export const ARAB_CURRENCY_CODES = [
  'SAR',
  'AED',
  'KWD',
  'QAR',
  'BHD',
  'OMR',
  'JOD',
  'IQD',
  'EGP',
  'LYD',
  'TND',
  'DZD',
  'MAD',
] as const satisfies readonly CurrencyCode[];

/** Used for a currency without an entry above, e.g. one set before this list changed. */
export const FALLBACK_SHIPPING_PRICES = { standard: 5, express: 15 };

export function getCurrency(code: string): CurrencyInfo | undefined {
  return CURRENCIES.find((c) => c.code === code);
}
