import type { MetadataRoute } from 'next';

/**
 * robots.txt of the platform domain. Store addresses (subdomains and custom
 * domains) are rewritten by proxy.ts and get their own robots.txt.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard',
        '/stores',
        '/login',
        '/register',
        '/store/*/cart',
        '/store/*/checkout',
        '/store/*/orders/',
      ],
    },
  };
}
