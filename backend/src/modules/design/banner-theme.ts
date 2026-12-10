import { storeThemeSchema, type StoreTheme } from '@multistore/shared';

/**
 * What the picture model is asked for. Tags are already checked (letters,
 * numbers, spaces and a few signs), so they can only describe the subject.
 * Words drawn by picture models come out garbled, so the picture has none:
 * the store's name is the banner heading instead.
 */
export function bannerPrompt(tags: string[]): string {
  const subject = tags.join(', ');
  // The picture model ignores "no text" and even draws more letters when text
  // is mentioned, and words like "banner", "shop" or "website" bring signs and
  // page mockups. So the prompt only describes what should be seen: plain,
  // unbranded products on a seamless background.
  return [
    `Wide panoramic minimalist still-life product photograph of ${subject}.`,
    'Plain unbranded items with smooth blank surfaces, neatly arranged on a clean light surface against a seamless soft pastel backdrop.',
    'The products sit in the right third of the frame; the left half is calm, empty, softly lit backdrop.',
    'Soft natural window light, gentle shadows, premium editorial style, shallow depth of field, high detail.',
  ].join(' ');
}

/** The home page banner with this picture, as a full-width light banner. */
export function withBannerImage(
  theme: StoreTheme,
  image: { url: string; storageKey: string },
): StoreTheme {
  const sections = [...theme.sections];
  const index = sections.findIndex((s) => s.type === 'hero');
  const hero = index >= 0 ? sections[index] : null;
  const next = {
    ...(hero ?? { id: 'hero', type: 'hero', heading: null, subheading: null, ctaLabel: null }),
    type: 'hero',
    enabled: true,
    layout: 'cover',
    background: 'light',
    image,
  };
  if (index >= 0) sections[index] = next as StoreTheme['sections'][number];
  else sections.unshift(next as StoreTheme['sections'][number]);
  const parsed = storeThemeSchema.safeParse({ ...theme, sections });
  return parsed.success ? parsed.data : theme;
}
