/**
 * What a store owner edits on the "Shipping & payments" tab: shipping
 * methods, the payment methods checkout offers, and per-wilaya delivery
 * prices for stores that sell in Algerian dinars.
 */
import { z } from 'zod';
import { ALGERIA_WILAYAS } from '../constants/algeria.js';
import { idSchema, isEmptyNumberInput, moneySchema } from './common.js';

const daysSchema = z
  .number({ error: 'Must be a whole number of days' })
  .int({ error: 'Must be a whole number of days' })
  .min(0, { error: 'Must be 0 or more' })
  .max(365, { error: 'At most 365 days' })
  .nullable();

export const shippingMethodInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: 'Name is required' })
      .max(80, { error: 'Name must be at most 80 characters' }),
    description: z
      .string()
      .trim()
      .max(200, { error: 'Description must be at most 200 characters' })
      .default(''),
    price: moneySchema,
    minDays: z.preprocess((v) => (isEmptyNumberInput(v) ? null : v), daysSchema),
    maxDays: z.preprocess((v) => (isEmptyNumberInput(v) ? null : v), daysSchema),
    isActive: z.boolean().default(true),
  })
  .refine((m) => (m.minDays === null) === (m.maxDays === null), {
    error: 'Fill in both delivery days, or neither',
    path: ['maxDays'],
  })
  .refine((m) => m.minDays === null || m.maxDays === null || m.minDays <= m.maxDays, {
    error: 'Must be at least the minimum',
    path: ['maxDays'],
  });
export type ShippingMethodInput = z.infer<typeof shippingMethodInputSchema>;

/** New order of a store's shipping methods, as the list of all their ids. */
export const shippingOrderSchema = z.object({ ids: z.array(idSchema).min(1).max(50) });
export type ShippingOrderInput = z.infer<typeof shippingOrderSchema>;

export const paymentSettingsSchema = z
  .object({
    cashOnDelivery: z.boolean(),
    /** Card payments through Stripe Checkout (test mode). */
    stripe: z.boolean(),
  })
  .refine((p) => p.cashOnDelivery || p.stripe, {
    error: 'Turn on at least one payment method',
    path: ['cashOnDelivery'],
  });
export type PaymentSettingsInput = z.infer<typeof paymentSettingsSchema>;

const wilayaPrice = z
  .number({ error: 'Enter a price' })
  .min(0, { error: 'Must be 0 or more' })
  .max(100_000, { error: 'Price is too large' })
  .nullable();

/** Home and office prices for all 58 wilayas; null turns that delivery type off. */
export const wilayaRatesSchema = z
  .array(
    z.object({
      code: z.number().int().min(1).max(ALGERIA_WILAYAS.length),
      home: wilayaPrice,
      office: wilayaPrice,
    }),
  )
  .length(ALGERIA_WILAYAS.length, { error: 'Send a price for every wilaya' })
  .refine((rates) => new Set(rates.map((r) => r.code)).size === rates.length, {
    error: 'Each wilaya must appear once',
  })
  .refine((rates) => rates.some((r) => r.home !== null || r.office !== null), {
    error: 'Deliver to at least one wilaya',
  });

export const wilayaPricesSchema = z.object({ rates: wilayaRatesSchema });
export type WilayaPricesInput = z.infer<typeof wilayaPricesSchema>;
