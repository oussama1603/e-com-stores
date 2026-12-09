import { z } from 'zod';
import { ORDER_STATUSES } from '../constants/index.js';
import { emailSchema } from './auth.js';
import { idSchema, paginationQuerySchema } from './common.js';

export const orderStatusSchema = z.enum(ORDER_STATUSES);

const requiredText = (max: number) => z.string().trim().min(1, { error: 'Required' }).max(max);

export const shippingAddressSchema = z.object({
  line1: requiredText(200),
  line2: z.string().trim().max(200).optional(),
  city: requiredText(100),
  state: z.string().trim().max(100).optional(),
  postalCode: requiredText(20),
  country: requiredText(100),
});
export type ShippingAddress = z.infer<typeof shippingAddressSchema>;

/** Public storefront checkout. Prices are always read from the database, never from the client. */
export const checkoutSchema = z.object({
  customerName: requiredText(120),
  customerEmail: emailSchema,
  customerPhone: z.string().trim().max(40).optional(),
  shippingAddress: shippingAddressSchema,
  items: z
    .array(
      z.object({
        productId: idSchema,
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .min(1, { error: 'Your cart is empty' })
    .max(100),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const orderListQuerySchema = paginationQuerySchema.extend({
  status: orderStatusSchema.optional(),
  sortBy: z.enum(['createdAt', 'total', 'orderNumber']).default('createdAt'),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
