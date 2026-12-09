import type { CookieOptions, Response } from 'express';
import { env } from '../config/env.js';
import { durationToMs } from './jwt.js';

/**
 * httpOnly keeps the token away from page scripts. SameSite=Lax means the cookie is
 * not sent on cross-site POST, PATCH or DELETE requests, which protects the API
 * against CSRF without a separate token.
 */
function baseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  };
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(env.COOKIE_NAME, token, {
    ...baseOptions(),
    maxAge: durationToMs(env.JWT_EXPIRES_IN),
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(env.COOKIE_NAME, baseOptions());
}
