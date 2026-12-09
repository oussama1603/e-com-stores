import { Prisma } from '../../generated/prisma/client.js';

/**
 * Shoppers have no accounts, so a "customer" is the set of a store's orders
 * that share a contact: the email (case-insensitive) when the order has one,
 * otherwise the phone number's digits. This SQL expression computes that key
 * for a row of "orders"; the same rule is used everywhere.
 */
export const customerKeySql = Prisma.sql`(CASE
  WHEN NULLIF(BTRIM(customer_email), '') IS NOT NULL THEN 'e:' || LOWER(BTRIM(customer_email))
  ELSE 'p:' || REGEXP_REPLACE(COALESCE(customer_phone, ''), '[^0-9]', '', 'g')
END)`;

export function customerKeyOf(email: string | null, phone: string | null): string {
  const mail = email?.trim();
  if (mail) return `e:${mail.toLowerCase()}`;
  return `p:${(phone ?? '').replace(/[^0-9]/g, '')}`;
}

/** The key as a URL-safe id. */
export const encodeCustomerId = (key: string) => Buffer.from(key, 'utf8').toString('base64url');

/** Back from a URL id to the key; null when it is not one of ours. */
export function decodeCustomerId(id: string): string | null {
  if (!/^[A-Za-z0-9_-]{1,400}$/.test(id)) return null;
  const key = Buffer.from(id, 'base64url').toString('utf8');
  return /^(e:.+|p:[0-9]*)$/.test(key) ? key : null;
}
