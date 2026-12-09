import { NextResponse, type NextRequest } from 'next/server';
import { STOREFRONT_HOST_HEADER, THEME_PREVIEW_COOKIE } from '@/lib/storefront-host';

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME ?? 'ms_session';
const ROOT_DOMAIN = (process.env.STOREFRONT_ROOT_DOMAIN?.trim() || 'localhost:3000').toLowerCase();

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

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const subdomain = storeSubdomain(request.headers.get('host'));

  // <store>.<root domain>/<path> is served by the storefront at /store/<store>/<path>.
  if (subdomain) {
    const url = request.nextUrl.clone();
    url.pathname = `/store/${subdomain}${pathname === '/' ? '' : pathname}`;
    const headers = new Headers(request.headers);
    headers.set(STOREFRONT_HOST_HEADER, 'subdomain');
    return NextResponse.rewrite(url, { request: { headers } });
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
  matcher: ['/((?!api/|uploads/|_next/|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)'],
};
