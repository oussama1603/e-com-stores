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

export const storeSettingsSchema = z.object({
  contact: z.object({
    email: z.union([z.literal(''), z.email({ error: 'Enter a valid email address' })]).default(''),
    phone: z.string().trim().max(40).default(''),
    address: z.string().trim().max(300).default(''),
  }),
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
  pages: z.object({
    about: storePageSchema,
    terms: storePageSchema,
    privacy: storePageSchema,
    shippingReturns: storePageSchema,
  }),
});
export type StoreSettings = z.infer<typeof storeSettingsSchema>;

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
