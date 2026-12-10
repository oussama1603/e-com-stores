import { createDefaultTheme, storeTagsSchema } from '@multistore/shared';
import { describe, expect, it } from 'vitest';
import { bannerPrompt, withBannerImage } from '../modules/design/banner-theme.js';

describe('store tags', () => {
  it('trims, keeps the first spelling of duplicates and allows brand names', () => {
    expect(storeTagsSchema.parse([' Clothes ', 'clothes', "Levi's", 'H&M'])).toEqual([
      'Clothes',
      "Levi's",
      'H&M',
    ]);
  });
  it('refuses odd characters and more than 8 tags', () => {
    expect(storeTagsSchema.safeParse(['<script>']).success).toBe(false);
    expect(storeTagsSchema.safeParse(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']).success).toBe(
      false,
    );
  });
});

describe('bannerPrompt', () => {
  it('describes the products from the tags without words that bring signs', () => {
    const prompt = bannerPrompt(['clothes', 'streetwear']);
    expect(prompt).toContain('clothes, streetwear');
    expect(prompt).toMatch(/unbranded/i);
    expect(prompt).not.toMatch(/banner|website|shop|text/i);
  });
});

describe('withBannerImage', () => {
  const image = { url: '/uploads/branding/s1/a.jpg', storageKey: 'branding/s1/a.jpg' };

  it('puts the picture behind the text of a light hero and keeps its texts', () => {
    const base = createDefaultTheme();
    base.sections = base.sections.map((s) =>
      s.type === 'hero' ? { ...s, heading: 'My heading' } : s,
    );
    const hero = withBannerImage(base, image).sections.find((s) => s.type === 'hero');
    expect(hero).toMatchObject({
      layout: 'cover',
      background: 'light',
      image,
      heading: 'My heading',
    });
  });

  it('adds a hero at the top when the home page has none', () => {
    const base = createDefaultTheme();
    base.sections = base.sections.filter((s) => s.type !== 'hero');
    const sections = withBannerImage(base, image).sections;
    expect(sections[0]).toMatchObject({ type: 'hero', image });
  });
});
