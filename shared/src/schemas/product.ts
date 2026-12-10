import { z } from 'zod';
import { MAX_PRODUCT_IMAGES, PRODUCT_STATUSES } from '../constants/index.js';
import { idSchema, isEmptyNumberInput, moneySchema, paginationQuerySchema } from './common.js';

export const productStatusSchema = z.enum(PRODUCT_STATUSES);

export const productImageInputSchema = z.object({
  url: z.string().trim().min(1).max(500),
  storageKey: z.string().trim().min(1).max(300),
});
export type ProductImageInput = z.infer<typeof productImageInputSchema>;

/** Most choices a product can have. */
export const MAX_PRODUCT_VARIANTS = 30;

/** One choice of a product, such as a size or a bottle volume. */
export const productVariantInputSchema = z.object({
  /** Present for a choice that already exists, so carts and orders keep pointing at it. */
  id: idSchema.optional(),
  label: z
    .string()
    .trim()
    .min(1, { error: 'Each choice needs a name' })
    .max(40, { error: 'A choice name must be at most 40 characters' }),
  /** Empty means the product's price. */
  price: moneySchema.nullish().transform((value) => value ?? null),
  stock: z
    .number({ error: 'Stock must be a number' })
    .int({ error: 'Stock must be a whole number' })
    .min(0, { error: 'Stock cannot be negative' })
    .max(1_000_000, { error: 'Stock is too large' }),
});
export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;

export const productInputSchema = z
  .object({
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
    /** What the choices are called ("Size", "Volume"); needed when there are choices. */
    optionName: z
      .string()
      .trim()
      .max(30, { error: 'The option name must be at most 30 characters' })
      .nullish()
      .transform((value) => value || null),
    variants: z
      .array(productVariantInputSchema)
      .max(MAX_PRODUCT_VARIANTS, { error: `At most ${MAX_PRODUCT_VARIANTS} choices` })
      .default([]),
  })
  .superRefine((product, ctx) => {
    if (product.variants.length === 0) return;
    if (!product.optionName) {
      ctx.addIssue({
        code: 'custom',
        path: ['optionName'],
        message: 'Name the option, such as Size or Volume',
      });
    }
    const seen = new Set<string>();
    product.variants.forEach((variant, index) => {
      const key = variant.label.toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'label'],
          message: 'Two choices have the same name',
        });
      }
      seen.add(key);
    });
  })
  // With choices, the product's stock is the sum of theirs.
  .transform((product) =>
    product.variants.length > 0
      ? { ...product, stock: product.variants.reduce((sum, v) => sum + v.stock, 0) }
      : { ...product, optionName: null },
  );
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
