/**
 * Requests made by storefront visitors: browsing the catalog, pricing a cart
 * and placing an order. Customer-facing forms build these schemas with
 * translated messages; the API uses the English defaults.
 */
import { z } from 'zod';
import { idSchema } from './common.js';

export const STOREFRONT_SORTS = ['newest', 'price-asc', 'price-desc', 'name'] as const;
export type StorefrontSort = (typeof STOREFRONT_SORTS)[number];

export const STOREFRONT_PAGE_SIZE = 12;
export const MAX_CART_LINES = 50;
export const MAX_LINE_QUANTITY = 99;

export const storefrontProductQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(STOREFRONT_PAGE_SIZE),
  q: z.string().trim().max(100).optional(),
  /** Category slug. */
  category: z.string().trim().max(120).optional(),
  sort: z.enum(STOREFRONT_SORTS).catch('newest').default('newest'),
  inStock: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});
export type StorefrontProductQuery = z.infer<typeof storefrontProductQuerySchema>;

export const cartItemSchema = z.object({
  productId: idSchema,
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
});
export type CartItemInput = z.infer<typeof cartItemSchema>;

export const cartQuoteSchema = z.object({
  items: z.array(cartItemSchema).max(MAX_CART_LINES),
  shippingMethodId: idSchema.optional(),
});
export type CartQuoteInput = z.infer<typeof cartQuoteSchema>;

export const STOREFRONT_PAYMENT_METHODS = ['CASH_ON_DELIVERY', 'CARD'] as const;
export type StorefrontPaymentMethod = (typeof STOREFRONT_PAYMENT_METHODS)[number];

/** Messages shown on checkout fields; the storefront passes its translations. */
export interface CheckoutMessages {
  required: string;
  invalidEmail: string;
}

const ENGLISH_CHECKOUT_MESSAGES: CheckoutMessages = {
  required: 'This field is required',
  invalidEmail: 'Enter a valid email address',
};

export function createCheckoutSchema(messages: CheckoutMessages = ENGLISH_CHECKOUT_MESSAGES) {
  const required = (max: number) => z.string().trim().min(1, { error: messages.required }).max(max);
  const optional = (max: number) => z.string().trim().max(max).default('');

  return z.object({
    items: z.array(cartItemSchema).min(1).max(MAX_CART_LINES),
    shippingMethodId: idSchema,
    paymentMethod: z.enum(STOREFRONT_PAYMENT_METHODS),
    customer: z.object({
      name: required(120),
      email: z
        .string()
        .trim()
        .min(1, { error: messages.required })
        .pipe(z.email({ error: messages.invalidEmail }))
        .transform((v) => v.toLowerCase()),
      phone: required(40),
    }),
    address: z.object({
      line1: required(200),
      line2: optional(200),
      city: required(120),
      region: optional(120),
      postalCode: optional(20),
      country: required(120),
    }),
  });
}

export const checkoutSchema = createCheckoutSchema();
export type CheckoutInput = z.infer<typeof checkoutSchema>;
/** Shape of the checkout form before defaults are applied. */
export type CheckoutFormValues = z.input<typeof checkoutSchema>;
