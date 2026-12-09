import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME ?? 'ms_session';

/** Admin areas that need a session. The storefront (/store/...) and auth pages stay public. */
const PROTECTED_PREFIXES = ['/dashboard', '/stores', '/settings'];

/**
 * Fast first check: visitors without a session cookie are sent to the login page
 * before any rendering. The admin layout still verifies the session with the API,
 * so an expired or forged cookie is caught there.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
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
  matcher: ['/dashboard/:path*', '/stores/:path*', '/settings/:path*'],
};
