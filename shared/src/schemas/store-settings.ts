/**
 * Store settings kept as one JSON document on the store: public contact
 * details, which payment methods checkout offers, and the text of the footer
 * pages. Fields that need their own queries (name, language, currency, status,
 * logo, shipping methods) live in regular columns or tables instead.
 */
import { z } from 'zod';
import { getMessages, interpolate } from '../locales/index.js';

export const STORE_PAGE_KEYS = ['about', 'terms', 'privacy', 'shippingReturns'] as const;
export type StorePageKey = (typeof STORE_PAGE_KEYS)[number];

const storePageSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Title is required' })
    .max(80, { error: 'Title must be at most 80 characters' }),
  body: z.string().trim().max(20_000, { error: 'Text must be at most 20000 characters' }),
});
export type StorePage = z.infer<typeof storePageSchema>;

export const storeContactSchema = z.object({
  email: z.union([z.literal(''), z.email({ error: 'Enter a valid email address' })]).default(''),
  phone: z.string().trim().max(40, { error: 'Phone must be at most 40 characters' }).default(''),
  address: z
    .string()
    .trim()
    .max(300, { error: 'Address must be at most 300 characters' })
    .default(''),
});
export type StoreContact = z.infer<typeof storeContactSchema>;

export const storePagesSchema = z.object({
  about: storePageSchema,
  terms: storePageSchema,
  privacy: storePageSchema,
  shippingReturns: storePageSchema,
});
export type StorePages = z.infer<typeof storePagesSchema>;

/**
 * A Meta (Facebook) Pixel ID from Events Manager: digits only. An empty value
 * means no pixel. A pasted line such as "Pixel ID: 1234..." keeps its digits.
 */
export const metaPixelIdSchema = z
  .string()
  .trim()
  .max(60)
  .transform((v) => (/^[^\d]*\d[\d\s]*$/.test(v) ? v.replace(/\D/g, '') : v))
  .refine((v) => v === '' || /^\d{10,20}$/.test(v), {
    error: 'Enter the Pixel ID from Meta Events Manager (numbers only)',
  })
  .transform((v) => v || null)
  .nullable()
  .default(null);

/**
 * Words that describe the store ("clothes", "streetwear", a brand name), used
 * to make its banner picture. Kept short and plain; duplicates are removed.
 */
export const storeTagSchema = z
  .string()
  .trim()
  .min(1)
  .max(30, { error: 'A tag can be at most 30 characters' })
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} '&.-]*$/u, {
    error: 'Use letters, numbers and spaces in tags',
  });
export const storeTagsSchema = z
  .array(storeTagSchema)
  .max(8, { error: 'Up to 8 tags' })
  .transform((tags) =>
    tags.filter((t, i) => tags.findIndex((o) => o.toLowerCase() === t.toLowerCase()) === i),
  );
export const MAX_STORE_TAGS = 8;

export const storeTrackingSchema = z.object({ metaPixelId: metaPixelIdSchema });
export type StoreTracking = z.infer<typeof storeTrackingSchema>;

export const storeSettingsSchema = z.object({
  contact: storeContactSchema,
  payments: z
    .object({
      cashOnDelivery: z.boolean().default(true),
      /** Card payments through Stripe in test mode, configured on the platform. */
      stripe: z.boolean().default(false),
    })
    .refine((p) => p.cashOnDelivery || p.stripe, {
      error: 'Turn on at least one payment method',
    }),
  /**
   * Delivery prices the owner changed, by wilaya code (DZD stores only).
   * Wilayas not listed use the defaults in constants/algeria.ts; null means
   * no delivery of that type to the wilaya.
   */
  wilayaDelivery: z
    .record(
      z.string().regex(/^\d{1,2}$/),
      z.object({
        home: z.number().min(0).max(100_000).nullable(),
        office: z.number().min(0).max(100_000).nullable(),
      }),
    )
    .default({}),
  pages: storePagesSchema,
  /** Ad and analytics tags the storefront loads, after the shopper agrees. */
  tracking: storeTrackingSchema.default({ metaPixelId: null }),
  /** Describe the store; used for its generated banner picture. */
  tags: storeTagsSchema.default([]),
});
export type StoreSettings = z.infer<typeof storeSettingsSchema>;

/**
 * PATCH /api/stores/:storeId/settings: the public contact details and the
 * footer pages. Payment settings have their own endpoint.
 */
export const updateStoreSettingsSchema = z
  .object({ contact: storeContactSchema, pages: storePagesSchema, tracking: storeTrackingSchema })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { error: 'Nothing to update' });
export type UpdateStoreSettingsInput = z.infer<typeof updateStoreSettingsSchema>;

/** PUT /api/stores/:storeId/logo: an image uploaded with ?folder=branding. */
export const storeLogoSchema = z.object({
  storageKey: z.string().trim().min(1).max(300),
});
export type StoreLogoInput = z.infer<typeof storeLogoSchema>;

/** The footer pages a store starts with, in `language`. */
export function createDefaultPages(language: string, storeName: string): StorePages {
  return createDefaultSettings(language, storeName).pages;
}

/** Settings for a new store, with footer pages written in the store's language. */
export function createDefaultSettings(language: string, storeName: string): StoreSettings {
  const { pages } = getMessages(language).defaults;
  const page = (title: string, body: string): StorePage => ({
    title,
    body: interpolate(body, { store: storeName }),
  });

  return {
    contact: { email: '', phone: '', address: '' },
    payments: { cashOnDelivery: true, stripe: false },
    wilayaDelivery: {},
    tracking: { metaPixelId: null },
    tags: [],
    pages: {
      about: page(pages.aboutTitle, pages.aboutBody),
      terms: page(pages.termsTitle, pages.termsBody),
      privacy: page(pages.privacyTitle, pages.privacyBody),
      shippingReturns: page(pages.shippingReturnsTitle, pages.shippingReturnsBody),
    },
  };
}

/** Reads stored settings; invalid or missing values fall back to the defaults. */
export function parseStoreSettings(
  value: unknown,
  language: string,
  storeName: string,
): StoreSettings {
  const result = storeSettingsSchema.safeParse(value);
  return result.success ? result.data : createDefaultSettings(language, storeName);
}
