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
  /** The second option's value ("Red") when the product has two options. */
  label2: z
    .string()
    .trim()
    .max(40, { error: 'A choice name must be at most 40 characters' })
    .nullish()
    .transform((value) => value || null),
  /** Empty means the product's price. */
  price: moneySchema.nullish().transform((value) => value ?? null),
  stock: z
    .number({ error: 'Stock must be a number' })
    .int({ error: 'Stock must be a whole number' })
    .min(0, { error: 'Stock cannot be negative' })
    .max(1_000_000, { error: 'Stock is too large' }),
});
export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;

/** A color dot such as #dc2626. */
export const swatchColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, { error: 'A color must look like #dc2626' })
  .transform((value) => value.toLowerCase());

const optionNameSchema = z
  .string()
  .trim()
  .max(30, { error: 'The option name must be at most 30 characters' })
  .nullish()
  .transform((value) => value || null);

/** The key of a choice: its value, or both values for two options. */
export function variantKey(variant: { label: string; label2?: string | null }): string {
  return `${variant.label.trim().toLowerCase()}\u0000${(variant.label2 ?? '').trim().toLowerCase()}`;
}

/** Most products in one pack, and of one product in a pack. */
export const MAX_PACK_ITEMS = 10;
export const MAX_PACK_ITEM_QUANTITY = 20;

/** One product of a pack: which product, the size the owner types (10 ml) and how many. */
export const packItemInputSchema = z.object({
  productId: idSchema,
  size: z
    .string()
    .trim()
    .max(40, { error: 'At most 40 characters' })
    .nullish()
    .transform((value) => value || null),
  quantity: z
    .number({ error: 'Enter a quantity' })
    .int({ error: 'Must be a whole number' })
    .min(1, { error: 'At least 1' })
    .max(MAX_PACK_ITEM_QUANTITY, { error: `At most ${MAX_PACK_ITEM_QUANTITY}` }),
});
export type PackItemInput = z.infer<typeof packItemInputSchema>;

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
    optionName: optionNameSchema,
    /** A second option ("Color"): each choice is then a combination of both. */
    option2Name: optionNameSchema,
    /** Color dots for option values, such as { Red: "#dc2626" }. */
    swatches: z.record(z.string().trim().min(1).max(40), swatchColorSchema).default({}),
    variants: z
      .array(productVariantInputSchema)
      .max(MAX_PRODUCT_VARIANTS, { error: `At most ${MAX_PRODUCT_VARIANTS} choices` })
      .default([]),
    /** A pack sells other products of the store together, for its own price. */
    isPack: z.boolean().default(false),
    packItems: z
      .array(packItemInputSchema)
      .max(MAX_PACK_ITEMS, { error: `At most ${MAX_PACK_ITEMS} products in a pack` })
      .default([]),
  })
  .superRefine((product, ctx) => {
    if (product.isPack) {
      if (product.variants.length > 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants'],
          message: 'A pack has no options: give each product its size instead',
        });
      }
      const total = product.packItems.reduce((sum, item) => sum + item.quantity, 0);
      if (total < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['packItems'],
          message: 'Put at least 2 items in the pack',
        });
      }
      const seen = new Set<string>();
      product.packItems.forEach((item, index) => {
        const key = `${item.productId}:${(item.size ?? '').toLowerCase()}`;
        if (seen.has(key)) {
          ctx.addIssue({
            code: 'custom',
            path: ['packItems', index, 'productId'],
            message: 'Already in the pack: change its quantity instead',
          });
        }
        seen.add(key);
      });
      return;
    }
    if (product.variants.length === 0) return;
    if (!product.optionName) {
      ctx.addIssue({
        code: 'custom',
        path: ['optionName'],
        message: 'Name the option, such as Size or Volume',
      });
    }
    const second = product.variants.some((v) => v.label2 !== null);
    if (second && !product.option2Name) {
      ctx.addIssue({
        code: 'custom',
        path: ['option2Name'],
        message: 'Name the second option, such as Color',
      });
    }
    const seen = new Set<string>();
    product.variants.forEach((variant, index) => {
      if (second && variant.label2 === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'label2'],
          message: 'Each choice needs a value for both options',
        });
      }
      const key = variantKey(variant);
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
  // With choices, the product's stock is the sum of theirs. Names and color
  // dots of options that are not used are dropped.
  .transform((product) => {
    // A pack has its own price and stock, and no choices.
    if (product.isPack) {
      return {
        ...product,
        optionName: null,
        option2Name: null,
        swatches: {},
        variants: [],
      };
    }
    if (product.variants.length === 0) {
      return { ...product, packItems: [], optionName: null, option2Name: null, swatches: {} };
    }
    const second = product.variants.some((v) => v.label2 !== null);
    const values = new Set(
      product.variants.flatMap((v) => (second && v.label2 ? [v.label, v.label2] : [v.label])),
    );
    return {
      ...product,
      packItems: [],
      option2Name: second ? product.option2Name : null,
      swatches: Object.fromEntries(
        Object.entries(product.swatches).filter(([value]) => values.has(value)),
      ),
      stock: product.variants.reduce((sum, v) => sum + v.stock, 0),
    };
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
