import type { Request, RequestHandler, Response } from 'express';
import { clearCustomerCookie, readCustomerCookie } from '../lib/customer-cookie.js';
import { verifyCustomerSession } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { publicStore } from '../modules/storefront/public-store.js';
import { HttpError } from '../utils/http-error.js';

/**
 * Reads the customer session of req.publicStore (place after loadPublicStore).
 * The token must name this store and the account must still exist in it.
 */
async function resolveCustomer(req: Request, res: Response) {
  const store = publicStore(req);
  const token = readCustomerCookie(req, store.id);
  if (!token) return null;
  const session = verifyCustomerSession(token);
  const customer =
    session && session.storeId === store.id
      ? await prisma.customer.findFirst({
          where: { id: session.customerId, storeId: store.id },
          select: { id: true, email: true },
        })
      : null;
  if (!customer) clearCustomerCookie(res, store.id);
  return customer;
}

/** Sets req.customer when a valid session is present; guests continue without one. */
export const optionalCustomer: RequestHandler = async (req, res, next) => {
  req.customer = (await resolveCustomer(req, res)) ?? undefined;
  next();
};

/** Requires a signed-in customer of this store. */
export const requireCustomer: RequestHandler = async (req, res, next) => {
  const customer = await resolveCustomer(req, res);
  if (!customer) throw HttpError.unauthorized('Please sign in to continue.');
  req.customer = customer;
  next();
};

export function currentCustomer(req: Request): { id: string; email: string } {
  if (!req.customer) throw HttpError.unauthorized();
  return req.customer;
}
