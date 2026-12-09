import { z } from 'zod';
import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX } from '../constants/index.js';

export const idSchema = z.string().trim().min(1, { error: 'Id is required' }).max(64);

export const sortOrderSchema = z.enum(['asc', 'desc']);
export type SortOrder = z.infer<typeof sortOrderSchema>;

/** Query-string pagination and search. Values arrive as strings, so they are coerced. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
  search: z.string().trim().max(100).optional(),
  sortOrder: sortOrderSchema.default('desc'),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** True when a number field was left empty (missing, or NaN from an empty number input). */
export const isEmptyNumberInput = (input: unknown) =>
  input === undefined || input === null || input === '' || Number.isNaN(input);

/** A money amount with at most two decimals, e.g. 19.99. */
export const moneySchema = z
  .number({
    error: (issue) => (isEmptyNumberInput(issue.input) ? 'Amount is required' : 'Must be a number'),
  })
  .min(0, { error: 'Must be 0 or more' })
  .max(1_000_000_000, { error: 'Amount is too large' })
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
    error: 'At most two decimal places',
  });
