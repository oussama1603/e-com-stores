import { idSchema } from '@multistore/shared';
import type { Request, RequestHandler } from 'express';
import type { Store } from '../generated/prisma/client.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/http-error.js';
import { currentUser } from './auth.js';

/**
 * Loads the store named by the :storeId route param and checks that the signed-in
 * user owns it. Another user's store gets the same 404 as a missing one, so store
 * ids cannot be probed. Must run after requireAuth.
 */
export const loadOwnedStore: RequestHandler = async (req, _res, next) => {
  const user = currentUser(req);
  const parsed = idSchema.safeParse(req.params.storeId);
  if (!parsed.success) throw HttpError.notFound('Store not found');

  const store = await prisma.store.findFirst({
    where: { id: parsed.data, ownerId: user.id },
  });
  if (!store) throw HttpError.notFound('Store not found');

  req.store = store;
  next();
};

/** For handlers placed after loadOwnedStore. */
export function ownedStore(req: Request): Store {
  if (!req.store) throw HttpError.notFound('Store not found');
  return req.store;
}
