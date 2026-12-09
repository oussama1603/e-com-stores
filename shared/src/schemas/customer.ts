/**
 * Storefront customer accounts: sign-up, sign-in, profile and saved addresses.
 * Each store has its own customers. Forms build these schemas with the
 * store's translated messages; the API uses the English defaults.
 */
import { z } from 'zod';
import { ALGERIA_WILAYAS } from '../constants/algeria.js';
import { algerianPhoneSchema } from './storefront.js';

/** Most addresses one customer can save in one store. */
export const MAX_CUSTOMER_ADDRESSES = 20;

/** Prefix of the customer session cookie; the store id follows, so stores never share a session. */
export const CUSTOMER_COOKIE_PREFIX = 'ms_customer_';

export const customerCookieName = (storeId: string) => `${CUSTOMER_COOKIE_PREFIX}${storeId}`;

export interface CustomerMessages {
  required: string;
  invalidEmail: string;
  invalidPhone: string;
  chooseWilaya: string;
  passwordTooShort: string;
  passwordWeak: string;
}

const ENGLISH_CUSTOMER_MESSAGES: CustomerMessages = {
  required: 'This field is required',
  invalidEmail: 'Enter a valid email address',
  invalidPhone: 'Enter a valid phone number',
  chooseWilaya: 'Choose a wilaya',
  passwordTooShort: 'Use at least 8 characters',
  passwordWeak: 'Use at least one letter and one number',
};

function pieces(m: CustomerMessages) {
  return {
    name: z.string().trim().min(1, { error: m.required }).max(120),
    email: z
      .string()
      .trim()
      .min(1, { error: m.required })
      .pipe(z.email({ error: m.invalidEmail }).max(254))
      .transform((v) => v.toLowerCase()),
    optionalPhone: z.string().trim().max(40).default(''),
    newPassword: z
      .string()
      .min(8, { error: m.passwordTooShort })
      .max(128)
      .regex(/[A-Za-z\p{L}]/u, { error: m.passwordWeak })
      .regex(/[0-9]/, { error: m.passwordWeak }),
    password: z.string().min(1, { error: m.required }).max(128),
  };
}

export function createCustomerRegisterSchema(m: CustomerMessages = ENGLISH_CUSTOMER_MESSAGES) {
  const p = pieces(m);
  return z.object({
    name: p.name,
    email: p.email,
    phone: p.optionalPhone,
    password: p.newPassword,
  });
}
export const customerRegisterSchema = createCustomerRegisterSchema();
export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;

export function createCustomerLoginSchema(m: CustomerMessages = ENGLISH_CUSTOMER_MESSAGES) {
  const p = pieces(m);
  return z.object({ email: p.email, password: p.password });
}
export const customerLoginSchema = createCustomerLoginSchema();
export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;

export function createCustomerProfileSchema(m: CustomerMessages = ENGLISH_CUSTOMER_MESSAGES) {
  const p = pieces(m);
  return z.object({ name: p.name, phone: p.optionalPhone });
}
export const customerProfileSchema = createCustomerProfileSchema();
export type CustomerProfileInput = z.infer<typeof customerProfileSchema>;

export function createCustomerPasswordSchema(m: CustomerMessages = ENGLISH_CUSTOMER_MESSAGES) {
  const p = pieces(m);
  return z.object({ currentPassword: p.password, newPassword: p.newPassword });
}
export const customerPasswordSchema = createCustomerPasswordSchema();
export type CustomerPasswordInput = z.infer<typeof customerPasswordSchema>;

/** Street address, for every store except DZD ones. */
export function createStandardAddressSchema(m: CustomerMessages = ENGLISH_CUSTOMER_MESSAGES) {
  const required = (max: number) => z.string().trim().min(1, { error: m.required }).max(max);
  const optional = (max: number) => z.string().trim().max(max).default('');
  return z.object({
    fullName: required(120),
    phone: optional(40),
    line1: required(200),
    line2: optional(200),
    city: required(120),
    region: optional(120),
    postalCode: optional(20),
    country: required(120),
    isDefault: z.boolean().default(false),
  });
}

/** Wilaya address, for DZD stores: name, Algerian phone and wilaya. */
export function createWilayaAddressSchema(m: CustomerMessages = ENGLISH_CUSTOMER_MESSAGES) {
  return z.object({
    fullName: z.string().trim().min(1, { error: m.required }).max(120),
    phone: algerianPhoneSchema(m),
    wilaya: z.coerce
      .number({ error: m.chooseWilaya })
      .int({ error: m.chooseWilaya })
      .min(1, { error: m.chooseWilaya })
      .max(ALGERIA_WILAYAS.length, { error: m.chooseWilaya }),
    isDefault: z.boolean().default(false),
  });
}

export type StandardAddressInput = z.infer<ReturnType<typeof createStandardAddressSchema>>;
export type WilayaAddressInput = z.infer<ReturnType<typeof createWilayaAddressSchema>>;
export type CustomerAddressInput = StandardAddressInput | WilayaAddressInput;
