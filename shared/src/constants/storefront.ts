/**
 * Host labels that can never be a store subdomain, because the platform uses
 * them or because they would confuse customers.
 */
export const RESERVED_SUBDOMAINS: readonly string[] = [
  'www',
  'api',
  'app',
  'admin',
  'dashboard',
  'login',
  'register',
  'auth',
  'account',
  'store',
  'stores',
  'shop',
  'static',
  'assets',
  'cdn',
  'uploads',
  'media',
  'mail',
  'email',
  'smtp',
  'ftp',
  'help',
  'support',
  'docs',
  'status',
  'blog',
  'billing',
  'localhost',
];

/** A valid DNS label: lowercase letters, digits and inner hyphens, 3 to 63 characters. */
export const SUBDOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/;

export function isReservedSubdomain(label: string): boolean {
  return RESERVED_SUBDOMAINS.includes(label.toLowerCase());
}

/** Default shipping prices for a new store, in its currency. Owners can change them later. */
export const DEFAULT_SHIPPING_PRICES: Record<string, { standard: number; express: number }> = {
  USD: { standard: 4.99, express: 12.99 },
  EUR: { standard: 4.99, express: 12.99 },
  SAR: { standard: 20, express: 45 },
  ILS: { standard: 25, express: 55 },
};
export const FALLBACK_SHIPPING_PRICES = { standard: 5, express: 15 };
