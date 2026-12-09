import { z } from 'zod';
import { ORDER_STATUSES, type OrderStatus } from '../constants/index.js';
import { paginationQuerySchema } from './common.js';
import type { StorefrontPaymentMethod } from './storefront.js';

export const orderStatusSchema = z.enum(ORDER_STATUSES);

/* Storefront checkout lives in ./storefront.ts. */

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const orderListQuerySchema = paginationQuerySchema.extend({
  status: orderStatusSchema.optional(),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'CARD']).optional(),
  sortBy: z.enum(['createdAt', 'total', 'orderNumber']).default('createdAt'),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const CUSTOMER_SORTS = ['lastOrderAt', 'totalSpent', 'orderCount', 'name'] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

export const customerListQuerySchema = paginationQuerySchema.extend({
  sortBy: z.enum(CUSTOMER_SORTS).default('lastOrderAt'),
});
export type CustomerListQuery = z.infer<typeof customerListQuerySchema>;

/**
 * Which statuses the owner may move an order to next.
 * - Cash on delivery: pending -> shipped -> delivered (or marked paid once the
 *   money is collected); cancelled at any point before delivery.
 * - Card: Stripe marks the order paid, so an unpaid card order can only be
 *   cancelled; a paid one ships and is delivered like any other.
 * Delivered and cancelled are final. Cancelling puts the stock back.
 */
export function nextOrderStatuses(
  status: OrderStatus,
  paymentMethod: StorefrontPaymentMethod,
): OrderStatus[] {
  switch (status) {
    case 'PENDING':
      return paymentMethod === 'CARD' ? ['CANCELLED'] : ['PAID', 'SHIPPED', 'CANCELLED'];
    case 'PAID':
      return ['SHIPPED', 'CANCELLED'];
    case 'SHIPPED':
      return ['DELIVERED', 'CANCELLED'];
    default:
      return [];
  }
}
