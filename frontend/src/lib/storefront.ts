import 'server-only';

/**
 * Where storefronts are served. In development every store answers on
 * <subdomain>.localhost:3000 (browsers resolve *.localhost without any hosts
 * file); in production set STOREFRONT_ROOT_DOMAIN to your domain.
 */
export function getStorefrontConfig() {
  return {
    rootDomain: process.env.STOREFRONT_ROOT_DOMAIN?.trim() || 'localhost:3000',
    protocol: process.env.STOREFRONT_PROTOCOL?.trim() === 'https' ? 'https' : 'http',
  } as const;
}

export interface StorefrontUrls {
  /** The store's own address, e.g. http://northwind.localhost:3000 */
  primary: string;
  /** Path-based fallback on the platform domain, e.g. http://localhost:3000/store/northwind */
  fallback: string;
  /** Connected custom domain, if any. */
  custom: string | null;
}

export function getStorefrontUrls(store: {
  subdomain: string;
  slug: string;
  customDomain?: string | null;
}): StorefrontUrls {
  const { rootDomain, protocol } = getStorefrontConfig();
  return {
    primary: `${protocol}://${store.subdomain}.${rootDomain}`,
    fallback: `${protocol}://${rootDomain}/store/${store.slug}`,
    custom: store.customDomain ? `${protocol}://${store.customDomain}` : null,
  };
}

/**
 * The address search engines and shared links should use: the connected
 * custom domain, otherwise the store's subdomain.
 */
export function storePublicUrl(store: { subdomain: string; customDomain?: string | null }): string {
  const { rootDomain, protocol } = getStorefrontConfig();
  return store.customDomain
    ? `${protocol}://${store.customDomain}`
    : `${protocol}://${store.subdomain}.${rootDomain}`;
}
