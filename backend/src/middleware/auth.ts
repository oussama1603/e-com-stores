import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { verifySession } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { clearSessionCookie } from '../lib/session-cookie.js';
import { HttpError } from '../utils/http-error.js';

/**
 * Requires a valid session cookie and sets `req.user`. The user is looked up so
 * that a deleted account cannot keep using a token that has not expired yet.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies?.[env.COOKIE_NAME];
  if (typeof token !== 'string' || token.length === 0) {
    throw HttpError.unauthorized();
  }

  const session = verifySession(token);
  if (!session) {
    clearSessionCookie(res);
    throw HttpError.unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true },
  });
  if (!user) {
    clearSessionCookie(res);
    throw HttpError.unauthorized('Your session has expired. Please sign in again.');
  }

  req.user = user;
  next();
};

/** For handlers placed after requireAuth: returns the signed-in user or throws. */
export function currentUser(req: Express.Request): { id: string; email: string } {
  if (!req.user) throw HttpError.unauthorized();
  return req.user;
}
