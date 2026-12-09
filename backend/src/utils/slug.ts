import { randomBytes } from 'node:crypto';

/**
 * Turns text into a URL-safe slug. Accents are removed; scripts without a
 * Latin form (Arabic, Hebrew, ...) produce an empty result, so callers pass
 * a fallback.
 */
export function slugify(input: string, fallback = 'item'): string {
  const slug = input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || fallback;
}

/** A short lowercase random suffix, e.g. "k3f9x2". */
export function randomSuffix(length = 6): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = randomBytes(length);
  let out = '';
  for (const byte of bytes) out += alphabet[byte % alphabet.length];
  return out;
}

/**
 * Returns `base` if it is free, otherwise `base-<suffix>`.
 * `isTaken` checks the database; uniqueness is still enforced by a unique index.
 */
export async function uniqueSlug(
  base: string,
  isTaken: (slug: string) => Promise<boolean>,
  maxAttempts = 5,
): Promise<string> {
  if (!(await isTaken(base))) return base;
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = `${base}-${randomSuffix()}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  return `${base}-${randomSuffix(10)}`;
}
