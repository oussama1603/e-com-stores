import { customerCookieName } from '@multistore/shared';
import type { CookieOptions, Request, Response } from 'express';
import { env } from '../config/env.js';
import { durationToMs } from './jwt.js';

/**
 * A customer's session lives in its own cookie per store (ms_customer_<storeId>).
 * Host-only (no Domain attribute), so a store's subdomain never shares it with
 * another store. httpOnly and SameSite=Lax, like the admin session.
 */
function baseOptions(): CookieOptions {
  return { httpOnly: true, secure: env.isProduction, sameSite: 'lax', path: '/' };
}

export function readCustomerCookie(req: Request, storeId: string): string | null {
  const value: unknown = req.cookies?.[customerCookieName(storeId)];
  return typeof value === 'string' && value.length > 0 && value.length < 2000 ? value : null;
}

export function setCustomerCookie(res: Response, storeId: string, token: string): void {
  res.cookie(customerCookieName(storeId), token, {
    ...baseOptions(),
    maxAge: durationToMs(env.CUSTOMER_SESSION_EXPIRES_IN),
  });
}

export function clearCustomerCookie(res: Response, storeId: string): void {
  res.clearCookie(customerCookieName(storeId), baseOptions());
}
