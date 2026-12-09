import 'express';
import type { Store } from '../generated/prisma/client.js';

declare global {
  namespace Express {
    interface Request {
      /** Set by the auth middleware once the session cookie is verified. */
      user?: { id: string; email: string };
      /** Set by loadOwnedStore: the :storeId store, guaranteed to belong to req.user. */
      store?: Store;
      /** Set by loadPublicStore: the active store a storefront request is for. */
      publicStore?: Store;
      /** Set by the customer auth middleware: the signed-in customer of req.publicStore. */
      customer?: { id: string; email: string };
    }
  }
}

export {};
