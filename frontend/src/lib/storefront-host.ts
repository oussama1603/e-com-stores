/**
 * Request header set by proxy.ts when a storefront is reached on its own
 * subdomain (northwind.localhost:3000) rather than the /store/<slug> fallback.
 * The proxy removes any copy sent by the visitor.
 */
export const STOREFRONT_HOST_HEADER = 'x-storefront-host';

/** Holds a theme preview token for one store's /store/<slug> pages (set in proxy.ts). */
export const THEME_PREVIEW_COOKIE = 'ms_theme_preview';
