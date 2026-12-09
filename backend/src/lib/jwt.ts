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

/** Converts "15m", "12h" or "7d" to milliseconds (format checked by the env schema). */
export function durationToMs(value: string): number {
  const amount = Number.parseInt(value, 10);
  const unit = value.at(-1);
  const factor =
    unit === 's' ? 1_000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return amount * factor;
}
