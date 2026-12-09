import type {
  ApiSuccess,
  CartQuote,
  CartQuoteInput,
  CheckoutInput,
  CustomerAddress,
  CustomerAddressInput,
  CustomerLoginInput,
  CustomerPasswordInput,
  CustomerProfileInput,
  CustomerRegisterInput,
  PlacedOrder,
  StorefrontCustomer,
} from '@multistore/shared';
import { ApiError } from './api-error';

/**
 * Browser calls to the public storefront API. Pricing a cart sends no cookies.
 * Orders and account calls send this origin's cookies so the API can read the
 * store's customer session (ms_customer_<storeId>); the API ignores the rest.
 */
async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  credentials: RequestCredentials = 'same-origin',
): Promise<T> {
  const res = await fetch(`/api/storefront${path}`, {
    method,
    credentials,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw await ApiError.fromResponse(res);
  if (res.status === 204) return undefined as T;
  return ((await res.json()) as ApiSuccess<T>).data;
}

const store = (slug: string) => `/${encodeURIComponent(slug)}`;
const account = (slug: string, rest: string) => `${store(slug)}/account${rest}`;

export const storefrontClient = {
  quote: (slug: string, input: CartQuoteInput) =>
    request<CartQuote>('POST', `${store(slug)}/cart/quote`, input, 'omit'),
  placeOrder: (slug: string, input: CheckoutInput) =>
    request<PlacedOrder>('POST', `${store(slug)}/orders`, input),
};

export const accountClient = {
  register: (slug: string, input: CustomerRegisterInput) =>
    request<StorefrontCustomer>('POST', account(slug, '/register'), input),
  login: (slug: string, input: CustomerLoginInput) =>
    request<StorefrontCustomer>('POST', account(slug, '/login'), input),
  logout: (slug: string) => request<void>('POST', account(slug, '/logout')),
  updateProfile: (slug: string, input: CustomerProfileInput) =>
    request<StorefrontCustomer>('PATCH', account(slug, '/me'), input),
  changePassword: (slug: string, input: CustomerPasswordInput) =>
    request<void>('PUT', account(slug, '/password'), input),
  createAddress: (slug: string, input: CustomerAddressInput) =>
    request<CustomerAddress>('POST', account(slug, '/addresses'), input),
  updateAddress: (slug: string, id: string, input: CustomerAddressInput) =>
    request<CustomerAddress>('PUT', account(slug, `/addresses/${encodeURIComponent(id)}`), input),
  setDefaultAddress: (slug: string, id: string) =>
    request<void>('POST', account(slug, `/addresses/${encodeURIComponent(id)}/default`)),
  deleteAddress: (slug: string, id: string) =>
    request<void>('DELETE', account(slug, `/addresses/${encodeURIComponent(id)}`)),
};
