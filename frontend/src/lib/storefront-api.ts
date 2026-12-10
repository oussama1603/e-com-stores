import 'server-only';
import {
  getMessages,
  type ApiSuccess,
  type Messages,
  type OrderConfirmation,
  type Paginated,
  type StorefrontCategory,
  type StorefrontPage,
  type StorefrontProduct,
  type StorefrontProductDetail,
  type StorefrontStore,
  type StorefrontAddressKind,
  type StorefrontSitemap,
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
  /** How the shopper reached the store, so card payments return to the same address. */
  address: StorefrontAddressKind;
}

/**
 * The store for the current request, resolved once per render. The route
 * param is the subdomain when proxy.ts rewrote a subdomain request, otherwise
 * the slug of the /store/<slug> address.
 */
export const getStorefront = cache(async (key: string): Promise<Storefront> => {
  const host = (await headers()).get(STOREFRONT_HOST_HEADER);
  const address: StorefrontAddressKind = host === 'subdomain' || host === 'domain' ? host : 'path';
  // On a subdomain or a custom domain, proxy.ts rewrote the request with the store's subdomain.
  const onSubdomain = address !== 'path';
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
    address,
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

export function fetchSitemap(store: StorefrontStore) {
  return storefrontFetch<ApiSuccess<StorefrontSitemap>>(path(store, '/sitemap')).then(
    (r) => r.data,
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
