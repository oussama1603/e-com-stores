import { z } from 'zod';
import { MAX_PRODUCT_IMAGES, PRODUCT_STATUSES } from '../constants/index.js';
import { idSchema, isEmptyNumberInput, moneySchema, paginationQuerySchema } from './common.js';

export const productStatusSchema = z.enum(PRODUCT_STATUSES);

export const productImageInputSchema = z.object({
  url: z.string().trim().min(1).max(500),
  storageKey: z.string().trim().min(1).max(300),
});
export type ProductImageInput = z.infer<typeof productImageInputSchema>;

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: 'Name must be at least 2 characters' })
    .max(120, { error: 'Name must be at most 120 characters' }),
  description: z
    .string()
    .trim()
    .max(5000, { error: 'Description must be at most 5000 characters' })
    .default(''),
  price: moneySchema,
  stock: z
    .number({
      error: (issue) =>
        isEmptyNumberInput(issue.input) ? 'Stock is required' : 'Stock must be a number',
    })
    .int({ error: 'Stock must be a whole number' })
    .min(0, { error: 'Stock cannot be negative' })
    .max(1_000_000, { error: 'Stock is too large' }),
  /** Optional stock keeping unit; empty means none. */
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .max(40, { error: 'SKU must be at most 40 characters' })
    .regex(/^([A-Z0-9][A-Z0-9-_]*)?$/, {
      error: 'SKU may contain only letters, numbers, dashes and underscores',
    })
    .nullish()
    .transform((value) => value || null),
  categoryId: idSchema.nullable().default(null),
  status: productStatusSchema.default('DRAFT'),
  images: z
    .array(productImageInputSchema)
    .max(MAX_PRODUCT_IMAGES, { error: `At most ${MAX_PRODUCT_IMAGES} images` })
    .default([]),
});
export type ProductInput = z.infer<typeof productInputSchema>;
export type ProductFormValues = z.input<typeof productInputSchema>;

export const productListQuerySchema = paginationQuerySchema.extend({
  status: productStatusSchema.optional(),
  categoryId: idSchema.optional(),
  lowStock: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sortBy: z.enum(['createdAt', 'name', 'price', 'stock']).default('createdAt'),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
