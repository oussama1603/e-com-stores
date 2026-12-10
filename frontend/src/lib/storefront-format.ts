/**
 * Number and date formatting for storefronts. Latin digits are forced so the
 * server and the browser always produce the same text (no hydration mismatch),
 * whatever their ICU defaults for Arabic are.
 */

import { displayPrice, getMessages, interpolate } from '@multistore/shared';
const localeFor = (language: string) => `${language}-u-nu-latn`;

/** Currencies whose prices are shown without decimals when they are whole numbers. */
const WHOLE_UNIT_CURRENCIES = new Set(['DZD', 'IQD']);

/**
 * A product card's price: "From 3,000 DZD" when its choices cost different
 * amounts, otherwise the plain price.
 */
export function formatCardPrice(
  product: { price: number; variants: { price: number }[] },
  currency: string,
  language: string,
): string {
  const { amount, from } = displayPrice(product);
  const price = formatPrice(amount, currency, language);
  return from ? interpolate(getMessages(language).product.priceFrom, { price }) : price;
}

/** A pack's price bought one by one, shown crossed out; null when it is not cheaper. */
export function formatRegularPrice(
  product: { price: number; pack: { regularPrice: number } | null },
  currency: string,
  language: string,
): string | null {
  if (!product.pack || product.pack.regularPrice <= product.price) return null;
  return formatPrice(product.pack.regularPrice, currency, language);
}

export function formatPrice(amount: number, currency: string, language: string): string {
  const whole = WHOLE_UNIT_CURRENCIES.has(currency) && Number.isInteger(amount);
  try {
    return new Intl.NumberFormat(localeFor(language), {
      style: 'currency',
      currency,
      ...(whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatOrderDate(iso: string, language: string): string {
  return new Intl.DateTimeFormat(localeFor(language), {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

/** Footer page keys as they appear in URLs. */
export const PAGE_URL_SLUGS = {
  about: 'about',
  terms: 'terms',
  privacy: 'privacy',
  shippingReturns: 'shipping-returns',
} as const;

export function pageKeyFromSlug(slug: string): keyof typeof PAGE_URL_SLUGS | null {
  const entry = Object.entries(PAGE_URL_SLUGS).find(([, value]) => value === slug);
  return entry ? (entry[0] as keyof typeof PAGE_URL_SLUGS) : null;
}

/** A link inside a store: basePath is "" on a subdomain, "/store/<slug>" otherwise. */
export function storeHref(basePath: string, path = '/'): string {
  if (path === '/' || path === '') return basePath || '/';
  return `${basePath}${path.startsWith('/') ? path : `/${path}`}`;
}
