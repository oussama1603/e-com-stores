import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ISSUER = 'multistore-api';
const AUDIENCE = 'multistore-admin';

export interface SessionPayload {
  /** User id. */
  sub: string;
  email: string;
}

export function signSession(payload: SessionPayload): string {
  return jwt.sign({ email: payload.email }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: payload.sub,
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

/** Returns the session payload, or null if the token is missing, malformed, expired or forged. */
export function verifySession(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (typeof decoded !== 'object' || typeof decoded.sub !== 'string') return null;
    const email = (decoded as { email?: unknown }).email;
    if (typeof email !== 'string') return null;
    return { sub: decoded.sub, email };
  } catch {
    return null;
  }
}

const PREVIEW_AUDIENCE = 'multistore-theme-preview';

/**
 * Token that lets the storefront show a store's unpublished theme. It names
 * one store, expires after 30 minutes and cannot be used as a session.
 */
export function signThemePreview(storeId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: storeId,
    issuer: ISSUER,
    audience: PREVIEW_AUDIENCE,
    expiresIn: '30m',
  });
}

/** The store id the preview token was issued for, or null when it is invalid or expired. */
export function verifyThemePreview(token: string): string | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: PREVIEW_AUDIENCE,
    });
    return typeof decoded === 'object' && typeof decoded.sub === 'string' ? decoded.sub : null;
  } catch {
    return null;
  }
}

const CUSTOMER_AUDIENCE = 'multistore-customer';

export interface CustomerSessionPayload {
  customerId: string;
  /** The store the account belongs to; a token is never valid in another store. */
  storeId: string;
}

/** Session of a storefront customer. It cannot be used in the admin, nor in another store. */
export function signCustomerSession(payload: CustomerSessionPayload): string {
  return jwt.sign({ store: payload.storeId }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: payload.customerId,
    issuer: ISSUER,
    audience: CUSTOMER_AUDIENCE,
    expiresIn: env.CUSTOMER_SESSION_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function verifyCustomerSession(token: string): CustomerSessionPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: CUSTOMER_AUDIENCE,
    });
    if (typeof decoded !== 'object' || typeof decoded.sub !== 'string') return null;
    const storeId = (decoded as { store?: unknown }).store;
    if (typeof storeId !== 'string') return null;
    return { customerId: decoded.sub, storeId };
  } catch {
    return null;
  }
}

/** Converts "15m", "12h" or "7d" to milliseconds (format checked by the env schema). */
export function durationToMs(value: string): number {
  const amount = Number.parseInt(value, 10);
  const unit = value.at(-1);
  const factor =
    unit === 's' ? 1_000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return amount * factor;
}
