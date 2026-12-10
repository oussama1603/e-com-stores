import { z } from 'zod';
import {
  getCurrency,
  getDefaultCurrency,
  isCurrencyForLanguage,
  LANGUAGE_CODES,
  STORE_STATUSES,
  usesWilayaDelivery,
} from '../constants/index.js';
import { paginationQuerySchema } from './common.js';
import { spreadsheetUrlSchema } from './order-sheet.js';
import { wilayaRatesSchema } from './shipping.js';
import { metaPixelIdSchema, storeTagsSchema } from './store-settings.js';

export const languageSchema = z.enum(LANGUAGE_CODES, { error: 'Choose a supported language' });
export const storeStatusSchema = z.enum(STORE_STATUSES);

export const storeNameSchema = z
  .string()
  .trim()
  .min(2, { error: 'Store name must be at least 2 characters' })
  .max(60, { error: 'Store name must be at most 60 characters' });

/**
 * The store builder asks for a name and a language. Languages used in several
 * countries (Arabic) also ask for a currency; when it is left out, the
 * language's default is used. Stores in Algerian dinars also need their
 * delivery prices per wilaya, read from the owner's price file.
 */
export const createStoreSchema = z
  .object({
    name: storeNameSchema,
    language: languageSchema,
    currency: z.string().trim().toUpperCase().optional(),
    wilayaRates: wilayaRatesSchema.optional(),
    /** Optional Google Sheet that receives the store's orders. */
    orderSheetUrl: spreadsheetUrlSchema.optional(),
    /** Optional Meta Pixel ID; also editable later in Settings. */
    metaPixelId: metaPixelIdSchema.optional(),
    /** Words describing the store, for its banner picture. */
    tags: storeTagsSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const currency = value.currency || getDefaultCurrency(value.language);
    if (usesWilayaDelivery(currency) && !value.wilayaRates) {
      ctx.addIssue({
        code: 'custom',
        path: ['wilayaRates'],
        message: 'Upload your delivery price file',
      });
    }
    if (value.currency && !isCurrencyForLanguage(value.language, value.currency)) {
      ctx.addIssue({
        code: 'custom',
        path: ['currency'],
        message: 'Choose one of the currencies offered for this language',
      });
    }
  });
export type CreateStoreInput = z.infer<typeof createStoreSchema>;

export const updateStoreSchema = z
  .object({
    name: storeNameSchema,
    language: languageSchema,
    status: storeStatusSchema,
    /**
     * Any supported currency. Prices are not converted, and switching to or
     * from DZD is refused by the API (Algerian checkout uses wilaya delivery).
     */
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .refine((code) => getCurrency(code) !== undefined, { error: 'Choose a supported currency' }),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { error: 'Nothing to update' });
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;

export const storeListQuerySchema = paginationQuerySchema.extend({
  status: storeStatusSchema.optional(),
  language: languageSchema.optional(),
  sortBy: z.enum(['createdAt', 'name']).default('createdAt'),
});
export type StoreListQuery = z.infer<typeof storeListQuerySchema>;
