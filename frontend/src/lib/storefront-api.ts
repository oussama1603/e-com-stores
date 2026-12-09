import 'server-only';
import {
  customerCookieName,
  getMessages,
  type ApiSuccess,
  type CustomerAddress,
  type CustomerOrderSummary,
  type Messages,
  type OrderConfirmation,
  type Paginated,
  type StorefrontCategory,
  type StorefrontPage,
  type StorefrontProduct,
  type StorefrontProductDetail,
  type StorefrontCustomer,
  type StorefrontStore,
} from '@multistore/shared';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from './api-error';
import { STOREFRONT_HOST_HEADER, THEME_PREVIEW_COOKIE } from './storefront-host';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';

/** Public storefront API call from the server. Visitor cookies are never forwarded. */
async function storefrontFetch<T>(path: string, extraHeaders: HeadersInit = {}): Promise<T> {
  const res = await fetch(`${BACKEND_URL}/api/storefront${path}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json', ...extraHeaders },
  });
  if (!res.ok) throw await ApiError.fromResponse(res);
  return (await res.json()) as T;
}

/** Turns API 404s into the Next.js not-found page. */
async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export interface Storefront {
  store: StorefrontStore;
  messages: Messages;
  /**
   * Prefix for links inside the store: "" on the store's own subdomain,
   * "/store/<slug>" on the platform domain.
   */
  basePath: string;
}

/**
 * The store for the current request, resolved once per render. The route
 * param is the subdomain when proxy.ts rewrote a subdomain request, otherwise
 * the slug of the /store/<slug> address.
 */
export const getStorefront = cache(async (key: string): Promise<Storefront> => {
  const onSubdomain = (await headers()).get(STOREFRONT_HOST_HEADER) === 'subdomain';
  const by = onSubdomain ? 'subdomain' : 'slug';
  // Only the preview cookie is passed on, never the visitor's other cookies.
  const previewToken = onSubdomain ? undefined : (await cookies()).get(THEME_PREVIEW_COOKIE)?.value;
  const { data: store } = await orNotFound(
    storefrontFetch<ApiSuccess<StorefrontStore>>(
      `/stores/${encodeURIComponent(key.toLowerCase())}?by=${by}`,
      previewToken ? { 'X-Theme-Preview': previewToken } : {},
    ),
  );
  return {
    store,
    messages: getMessages(store.language),
    basePath: onSubdomain ? '' : `/store/${store.slug}`,
  };
});

const path = (store: StorefrontStore, rest: string) => `/${encodeURIComponent(store.slug)}${rest}`;

export function fetchCategories(store: StorefrontStore) {
  return storefrontFetch<ApiSuccess<StorefrontCategory[]>>(path(store, '/categories')).then(
    (r) => r.data,
  );
}

export function fetchProducts(store: StorefrontStore, params: URLSearchParams) {
  return storefrontFetch<Paginated<StorefrontProduct>>(
    path(store, `/products?${params.toString()}`),
  );
}

export function fetchProduct(store: StorefrontStore, productSlug: string) {
  return orNotFound(
    storefrontFetch<ApiSuccess<StorefrontProductDetail>>(
      path(store, `/products/${encodeURIComponent(productSlug)}`),
    ),
  ).then((r) => r.data);
}

export function fetchPage(store: StorefrontStore, key: string) {
  return orNotFound(
    storefrontFetch<ApiSuccess<StorefrontPage>>(path(store, `/pages/${encodeURIComponent(key)}`)),
  ).then((r) => r.data);
}

export function fetchOrder(store: StorefrontStore, token: string) {
  return orNotFound(
    storefrontFetch<ApiSuccess<OrderConfirmation>>(
      path(store, `/orders/${encodeURIComponent(token)}`),
    ),
  ).then((r) => r.data);
}

/* Customer accounts */

/**
 * Account API call from the server, made as the visitor's customer session.
 * Only that store's customer cookie is forwarded, never the admin session or
 * any other cookie. Answers null when the visitor is not signed in.
 */
async function customerFetch<T>(store: StorefrontStore, rest: string): Promise<T | null> {
  const name = customerCookieName(store.id);
  const token = (await cookies()).get(name)?.value;
  if (!token) return null;
  try {
    return await storefrontFetch<T>(path(store, `/account${rest}`), {
      Cookie: `${name}=${token}`,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** The signed-in customer of this store, or null for guests. Resolved once per render. */
export const getCustomer = cache(
  async (store: StorefrontStore): Promise<StorefrontCustomer | null> =>
    (await customerFetch<ApiSuccess<StorefrontCustomer>>(store, '/me'))?.data ?? null,
);

export async function fetchCustomerOrders(store: StorefrontStore, page: number) {
  return customerFetch<Paginated<CustomerOrderSummary>>(store, `/orders?page=${page}`);
}

export async function fetchCustomerAddresses(store: StorefrontStore) {
  return (await customerFetch<ApiSuccess<CustomerAddress[]>>(store, '/addresses'))?.data ?? null;
}
