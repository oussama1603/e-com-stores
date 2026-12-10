/**
 * Custom domains: a store can answer on its owner's own domain (shop.example.com)
 * besides <subdomain>.<platform domain> and /store/<slug>.
 */
import { z } from 'zod';

/**
 * "https://Shop.Example.com/about" -> "shop.example.com". Returns the input
 * lowercased and trimmed when it is not a URL, so the schema can report it.
 */
export function normalizeDomain(input: string): string {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, ''); // scheme
  value = value.replace(/[/?#].*$/, ''); // path, query, fragment
  value = value.replace(/:\d+$/, ''); // port
  value = value.replace(/\.$/, ''); // trailing dot of a fully qualified name
  return value;
}

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/** A public host name: at least two labels and a letter-only top-level domain. */
export function isValidDomain(domain: string): boolean {
  if (domain.length > 253) return false;
  const labels = domain.split('.');
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return false;
  return /^[a-z]{2,63}$/.test(labels.at(-1)!) || /^xn--[a-z0-9-]+$/.test(labels.at(-1)!);
}

/** PUT /api/stores/:storeId/domain. null disconnects the domain. */
export const customDomainSchema = z.object({
  domain: z
    .string()
    .max(300)
    .transform(normalizeDomain)
    .refine(isValidDomain, { error: 'Enter a domain like shop.example.com' })
    .nullable(),
});
export type CustomDomainInput = z.infer<typeof customDomainSchema>;
