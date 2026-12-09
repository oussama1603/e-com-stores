import type {
  ApiSuccess,
  CartQuote,
  CartQuoteInput,
  CheckoutInput,
  PlacedOrder,
} from '@multistore/shared';
import { ApiError } from './api-error';

/**
 * Browser calls to the public storefront API. Cookies are never sent: a
 * visitor's cart and order do not depend on any admin session in the browser.
 */
async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api/storefront${path}`, {
    method: 'POST',
    credentials: 'omit',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await ApiError.fromResponse(res);
  return ((await res.json()) as ApiSuccess<T>).data;
}

export const storefrontClient = {
  quote: (slug: string, input: CartQuoteInput) =>
    post<CartQuote>(`/${encodeURIComponent(slug)}/cart/quote`, input),
  placeOrder: (slug: string, input: CheckoutInput) =>
    post<PlacedOrder>(`/${encodeURIComponent(slug)}/orders`, input),
};
