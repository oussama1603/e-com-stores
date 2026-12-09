import Stripe from 'stripe';
import { env } from '../config/env.js';

let client: Stripe | null | undefined;

/** The Stripe client, or null when STRIPE_SECRET_KEY is not set. Test keys only (see env.ts). */
export function getStripe(): Stripe | null {
  if (client === undefined) {
    client = env.STRIPE_SECRET_KEY
      ? new Stripe(env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 20_000 })
      : null;
  }
  return client;
}

/** Currencies Stripe counts in thousandths; the last digit must be 0. */
const THREE_DECIMAL = new Set(['BHD', 'JOD', 'KWD', 'OMR', 'TND']);
/** Currencies Stripe counts in whole units. */
const ZERO_DECIMAL = new Set([
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'JPY',
  'KMF',
  'KRW',
  'MGA',
  'PYG',
  'RWF',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
]);

/** Converts an amount in cents (hundredths) to the unit Stripe expects for the currency. */
export function toStripeAmount(cents: number, currency: string): number {
  const code = currency.toUpperCase();
  if (THREE_DECIMAL.has(code)) return cents * 10;
  if (ZERO_DECIMAL.has(code)) return Math.round(cents / 100);
  return cents;
}

/** Checkout page languages Stripe offers for our store languages ("auto" otherwise). */
export function stripeLocale(language: string): Stripe.Checkout.SessionCreateParams.Locale {
  return (['en', 'fr', 'es', 'de', 'pt', 'lt'] as const).find((l) => l === language) ?? 'auto';
}
