import type { Request, RequestHandler } from 'express';
import { z } from 'zod';
import type { Store } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';

export const storeKeySchema = z.string().trim().toLowerCase().min(1).max(80);

/** Loads the store named by :slug. Closed stores answer 403 so the storefront shows its closed page. */
export function loadPublicStore({ allowClosed = false } = {}): RequestHandler {
  return async (req, _res, next) => {
    const slug = storeKeySchema.safeParse(req.params.slug);
    if (!slug.success) throw HttpError.notFound('Store not found');
    const store = await prisma.store.findUnique({ where: { slug: slug.data } });
    if (!store) throw HttpError.notFound('Store not found');
    if (store.status !== 'ACTIVE' && !allowClosed) {
      throw new HttpError(403, 'This store is closed', 'STORE_CLOSED');
    }
    req.publicStore = store;
    next();
  };
}

export function publicStore(req: Request): Store {
  if (!req.publicStore) throw HttpError.notFound('Store not found');
  return req.publicStore;
}
