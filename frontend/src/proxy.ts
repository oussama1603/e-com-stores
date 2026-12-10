import { NextResponse, type NextRequest } from 'next/server';
import { STOREFRONT_HOST_HEADER, THEME_PREVIEW_COOKIE } from '@/lib/storefront-host';

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME ?? 'ms_session';
const ROOT_DOMAIN = (process.env.STOREFRONT_ROOT_DOMAIN?.trim() || 'localhost:3000').toLowerCase();
const ROOT_HOST = ROOT_DOMAIN.replace(/:\d+$/, '');
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';

/** Admin areas that need a session. The storefront (/store/...) and auth pages stay public. */
const PROTECTED_PREFIXES = ['/dashboard', '/stores', '/settings'];

/** Returns "northwind" for "northwind.localhost:3000" when the root domain is "localhost:3000". */
function storeSubdomain(host: string | null): string | null {
  if (!host) return null;
  const normalized = host.toLowerCase();
  const suffix = `.${ROOT_DOMAIN}`;
  if (!normalized.endsWith(suffix)) return null;
  const label = normalized.slice(0, -suffix.length);
  // Only one label (no nested subdomains), and "www" is the platform itself.
  if (!label || label.includes('.') || label === 'www') return null;
  return label;
}

/**
 * Host names that belong to the platform itself and are never looked up as a
 * custom domain: the root domain, www, localhost and bare IP addresses.
 */
function isPlatformHost(hostname: string): boolean {
  return (
    hostname === ROOT_HOST ||
    hostname === `www.${ROOT_HOST}` ||
    hostname.endsWith(`.${ROOT_HOST}`) ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    /^[\d.]+$/.test(hostname) ||
    hostname.startsWith('[')
  );
}

/** Custom domain -> store subdomain (null: no store), remembered for a minute. */
const domainCache = new Map<string, { subdomain: string | null; expires: number }>();
const DOMAIN_CACHE_MS = 60_000;
const DOMAIN_CACHE_MAX = 1000;

async function customDomainStore(hostname: string): Promise<string | null> {
  const cached = domainCache.get(hostname);
  if (cached && cached.expires > Date.now()) return cached.subdomain;

  let subdomain: string | null = null;
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/storefront/domains/${encodeURIComponent(hostname)}`,
      { signal: AbortSignal.timeout(3000) },
    );
    if (response.ok) {
      const body = (await response.json()) as { data?: { subdomain?: string } };
      subdomain = body.data?.subdomain ?? null;
    } else if (response.status !== 404) {
      return null; // API trouble: do not remember the answer.
    }
  } catch {
    return null;
  }
  if (domainCache.size >= DOMAIN_CACHE_MAX) domainCache.clear();
  domainCache.set(hostname, { subdomain, expires: Date.now() + DOMAIN_CACHE_MS });
  return subdomain;
}

/** Serves /<path> of a store host as /store/<subdomain>/<path>. */
function rewriteToStore(request: NextRequest, subdomain: string, kind: 'subdomain' | 'domain') {
  const { pathname } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = `/store/${subdomain}${pathname === '/' ? '' : pathname}`;
  const headers = new Headers(request.headers);
  headers.set(STOREFRONT_HOST_HEADER, kind);
  return NextResponse.rewrite(url, { request: { headers } });
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get('host');
  const subdomain = storeSubdomain(host);

  // <store>.<root domain>/<path> is served by the storefront at /store/<store>/<path>.
  if (subdomain) return rewriteToStore(request, subdomain, 'subdomain');

  // A custom domain connected in the store's settings is served the same way.
  const hostname = (host ?? '').toLowerCase().replace(/:\d+$/, '');
  if (hostname && !isPlatformHost(hostname)) {
    const store = await customDomainStore(hostname);
    if (store) return rewriteToStore(request, store, 'domain');
  }

  /**
   * Theme preview: /store/<slug>?preview=<token> keeps the token in a cookie
   * that only this store's pages receive, so the draft stays visible while
   * the owner clicks around. ?preview=off ends it. The API checks the token.
   */
  const preview = request.nextUrl.searchParams.get('preview');
  const storePath = /^\/store\/([^/]+)/.exec(pathname)?.[0];
  if (storePath && preview) {
    const url = request.nextUrl.clone();
    url.searchParams.delete('preview');
    const response = NextResponse.redirect(url);
    if (preview === 'off') {
      response.cookies.delete({ name: THEME_PREVIEW_COOKIE, path: storePath });
    } else if (/^[\w-]+\.[\w-]+\.[\w-]+$/.test(preview) && preview.length < 1000) {
      response.cookies.set(THEME_PREVIEW_COOKIE, preview, {
        path: storePath,
        httpOnly: true,
        sameSite: 'lax',
        secure: request.nextUrl.protocol === 'https:',
        maxAge: 30 * 60,
      });
    }
    return response;
  }

  // On the platform domain the header must never come from the visitor.
  if (pathname.startsWith('/store/')) {
    const headers = new Headers(request.headers);
    headers.delete(STOREFRONT_HOST_HEADER);
    return NextResponse.next({ request: { headers } });
  }

  /**
   * Fast first check for admin pages: visitors without a session cookie are sent
   * to the login page before any rendering. The admin layout still verifies the
   * session with the API, so an expired or forged cookie is caught there.
   */
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (isProtected && !request.cookies.has(SESSION_COOKIE)) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Everything except the API and upload proxies, Next.js internals and files with an extension.
  // robots.txt and sitemap.xml are listed apart so store hosts get their own.
  matcher: [
    '/((?!api/|uploads/|_next/|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)',
    '/robots.txt',
    '/sitemap.xml',
  ],
};
