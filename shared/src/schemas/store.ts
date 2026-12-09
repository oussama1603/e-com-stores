import { z } from 'zod';
import { LANGUAGE_CODES, STORE_STATUSES } from '../constants/index.js';
import { paginationQuerySchema } from './common.js';

export const languageSchema = z.enum(LANGUAGE_CODES, { error: 'Choose a supported language' });
export const storeStatusSchema = z.enum(STORE_STATUSES);

const storeNameSchema = z
  .string()
  .trim()
  .min(2, { error: 'Store name must be at least 2 characters' })
  .max(60, { error: 'Store name must be at most 60 characters' });

/** The store builder asks only for a name and a language. */
export const createStoreSchema = z.object({
  name: storeNameSchema,
  language: languageSchema,
});
export type CreateStoreInput = z.infer<typeof createStoreSchema>;

export const updateStoreSchema = z
  .object({
    name: storeNameSchema,
    language: languageSchema,
    status: storeStatusSchema,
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
