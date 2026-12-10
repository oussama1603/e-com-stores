/**
 * Requests made by storefront visitors: browsing the catalog, pricing a cart
 * and placing an order. Customer-facing forms build these schemas with
 * translated messages; the API uses the English defaults.
 */
import { z } from 'zod';
import { ALGERIA_WILAYAS, DELIVERY_TYPES } from '../constants/algeria.js';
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
  /** The chosen size, volume...; needed for products that have choices. */
  variantId: idSchema.nullish().transform((value) => value ?? null),
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
});
export type CartItemInput = z.infer<typeof cartItemSchema>;

/** Delivery to a wilaya, for stores that sell in Algerian dinars. */
export const wilayaDeliverySchema = z.object({
  wilaya: z.coerce.number().int().min(1).max(ALGERIA_WILAYAS.length),
  type: z.enum(DELIVERY_TYPES),
});
export type WilayaDeliveryInput = z.infer<typeof wilayaDeliverySchema>;

export const cartQuoteSchema = z.object({
  items: z.array(cartItemSchema).max(MAX_CART_LINES),
  shippingMethodId: idSchema.optional(),
  delivery: wilayaDeliverySchema.optional(),
});
export type CartQuoteInput = z.infer<typeof cartQuoteSchema>;

export const STOREFRONT_PAYMENT_METHODS = ['CASH_ON_DELIVERY', 'CARD'] as const;

/**
 * How the shopper reached the store: its subdomain, the /store/<slug> path on
 * the platform domain, or the owner's custom domain.
 */
export const STOREFRONT_ADDRESS_KINDS = ['subdomain', 'path', 'domain'] as const;
export type StorefrontAddressKind = (typeof STOREFRONT_ADDRESS_KINDS)[number];
export type StorefrontPaymentMethod = (typeof STOREFRONT_PAYMENT_METHODS)[number];

/** Messages shown on checkout fields; the storefront passes its translations. */
export interface CheckoutMessages {
  required: string;
  invalidPhone: string;
  chooseWilaya: string;
}

const ENGLISH_CHECKOUT_MESSAGES: CheckoutMessages = {
  required: 'This field is required',
  invalidPhone: 'Enter a valid phone number',
  chooseWilaya: 'Choose a wilaya',
};

/**
 * Algerian numbers, spaces allowed: mobiles 05/06/07 + 8 digits (0555 12 34 56)
 * and landlines 02/03/04 + 7 digits (021 12 34 56), or the same after +213 / 00213.
 */
const ALGERIAN_PHONE = /^(?:\+213|00213|0)(?:[5-7]\d{8}|[2-4]\d{7})$/;

function fields(messages: CheckoutMessages) {
  const required = (max: number) => z.string().trim().min(1, { error: messages.required }).max(max);
  return {
    required,
    optional: (max: number) => z.string().trim().max(max).default(''),
    items: z.array(cartItemSchema).min(1).max(MAX_CART_LINES),
    paymentMethod: z.enum(STOREFRONT_PAYMENT_METHODS),
    /**
     * Where the shopper is browsing, so card payments return to the same address:
     * the store's subdomain or the /store/<slug> fallback.
     */
    returnVia: z.enum(STOREFRONT_ADDRESS_KINDS).default('path'),
  };
}

/**
 * Checkout with a shipping method and an address (every currency except DZD).
 * Shoppers give only what delivery needs: name, phone, address, city and
 * postal code. No email is asked.
 */
export function createStandardCheckoutSchema(
  messages: CheckoutMessages = ENGLISH_CHECKOUT_MESSAGES,
) {
  const f = fields(messages);
  return z.object({
    mode: z.literal('standard'),
    items: f.items,
    returnVia: f.returnVia,
    shippingMethodId: idSchema,
    paymentMethod: f.paymentMethod,
    customer: z.object({
      name: f.required(120),
      phone: f.required(40),
    }),
    address: z.object({
      line1: f.required(200),
      city: f.required(120),
      postalCode: f.required(20),
    }),
  });
}

/**
 * Order delivered to a wilaya, at home or at the courier's office (DZD
 * stores). Used by the "Order now" form and by the cart checkout.
 */
export function createWilayaOrderSchema(messages: CheckoutMessages = ENGLISH_CHECKOUT_MESSAGES) {
  const f = fields(messages);
  return z.object({
    mode: z.literal('wilaya'),
    items: f.items,
    returnVia: f.returnVia,
    paymentMethod: f.paymentMethod,
    customer: z.object({
      firstName: f.required(60),
      lastName: f.required(60),
      phone: z
        .string()
        .trim()
        .min(1, { error: messages.required })
        .transform((v) => v.replace(/[\s.-]/g, ''))
        .pipe(z.string().regex(ALGERIAN_PHONE, { error: messages.invalidPhone })),
    }),
    delivery: z.object({
      wilaya: z.coerce
        .number({ error: messages.chooseWilaya })
        .int({ error: messages.chooseWilaya })
        .min(1, { error: messages.chooseWilaya })
        .max(ALGERIA_WILAYAS.length, { error: messages.chooseWilaya }),
      type: z.enum(DELIVERY_TYPES, { error: messages.required }),
    }),
  });
}

export function createCheckoutSchema(messages: CheckoutMessages = ENGLISH_CHECKOUT_MESSAGES) {
  return z.discriminatedUnion('mode', [
    createStandardCheckoutSchema(messages),
    createWilayaOrderSchema(messages),
  ]);
}

export const checkoutSchema = createCheckoutSchema();
export type CheckoutInput = z.infer<typeof checkoutSchema>;
/** What the storefront sends; fields with defaults (returnVia) may be left out. */
export type CheckoutRequest = z.input<typeof checkoutSchema>;
export type StandardCheckoutInput = Extract<CheckoutInput, { mode: 'standard' }>;
export type WilayaOrderInput = Extract<CheckoutInput, { mode: 'wilaya' }>;
