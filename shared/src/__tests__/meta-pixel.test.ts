import { describe, expect, it } from 'vitest';
import { createStoreSchema } from '../schemas/store.js';
import { metaPixelIdSchema, parseStoreSettings } from '../schemas/store-settings.js';

describe('metaPixelIdSchema', () => {
  it('accepts a Pixel ID and trims spaces', () => {
    expect(metaPixelIdSchema.parse(' 123456789012345 ')).toBe('123456789012345');
  });
  it('keeps the digits of a pasted label', () => {
    expect(metaPixelIdSchema.parse('Pixel ID: 1234 5678 9012 345')).toBe('123456789012345');
  });
  it('treats empty as no pixel', () => {
    expect(metaPixelIdSchema.parse('')).toBeNull();
    expect(metaPixelIdSchema.parse(null)).toBeNull();
  });
  it('refuses letters and scripts', () => {
    expect(metaPixelIdSchema.safeParse('<script>alert(1)</script>').success).toBe(false);
    expect(metaPixelIdSchema.safeParse('abc123').success).toBe(false);
    expect(metaPixelIdSchema.safeParse('12345').success).toBe(false);
  });
});

describe('tracking settings', () => {
  it('gives stores saved before the option no pixel', () => {
    const settings = parseStoreSettings(
      {
        contact: {},
        payments: { cashOnDelivery: true },
        pages: Object.fromEntries(
          ['about', 'terms', 'privacy', 'shippingReturns'].map((k) => [k, { title: k, body: '' }]),
        ),
      },
      'en',
      'Shop',
    );
    expect(settings.tracking.metaPixelId).toBeNull();
    expect(settings.contact.email).toBe('');
  });

  it('takes the pixel on the create store form', () => {
    const input = createStoreSchema.parse({
      name: 'Shop',
      language: 'en',
      metaPixelId: '123456789012345',
    });
    expect(input.metaPixelId).toBe('123456789012345');
  });
});
