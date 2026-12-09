import { z } from 'zod';
import { ORDER_STATUSES } from '../constants/index.js';
import { paginationQuerySchema } from './common.js';

export const orderStatusSchema = z.enum(ORDER_STATUSES);

/* Storefront checkout lives in ./storefront.ts. */

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const orderListQuerySchema = paginationQuerySchema.extend({
  status: orderStatusSchema.optional(),
  sortBy: z.enum(['createdAt', 'total', 'orderNumber']).default('createdAt'),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
