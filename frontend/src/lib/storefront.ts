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
    custom: store.customDomain ? `https://${store.customDomain}` : null,
  };
}
