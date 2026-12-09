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
