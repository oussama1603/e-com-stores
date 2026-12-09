import { randomBytes } from 'node:crypto';

// slugify is shared with the frontend, which previews store addresses.
export { slugify } from '@multistore/shared';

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
