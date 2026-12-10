import {
  cartQuoteSchema,
  checkoutSchema,
  visitSchema,
  type VisitInput,
  storefrontProductQuerySchema,
  type CartQuoteInput,
  type CheckoutInput,
} from '@multistore/shared';
import { Router, type Request, type RequestHandler } from 'express';
import { z } from 'zod';
import type { Store } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { verifySession } from '../../lib/jwt.js';
import { orderRateLimit, visitRateLimit } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../utils/http-error.js';
import { logger } from '../../lib/logger.js';
import { recordVisit } from '../visits/visits.service.js';
import * as service from './storefront.service.js';

/**
 * Public storefront API, mounted at /api/storefront. No session is needed.
 *
 *   GET  /stores/:key?by=slug|subdomain   store, theme and checkout options
 *   GET  /domains/:host                   the store connected to a custom domain
 *   GET  /:slug/categories
 *   GET  /:slug/sitemap                   product and category slugs for sitemap.xml
 *   GET  /:slug/products                  search, category, sort, inStock, page
 *   GET  /:slug/products/:productSlug     product and related products
 *   GET  /:slug/pages/:page               footer page text
 *   POST /:slug/cart/quote                current prices and stock for a cart
 *   POST /:slug/orders                    place an order
 *   GET  /:slug/orders/:token             order confirmation (checks a pending card payment)
 *   POST /:slug/orders/:token/pay         the open payment page of an unpaid card order
 *   POST /:slug/visits                    a page opened, or still open (visitor analytics)
 */
export const storefrontRouter = Router();

const keySchema = z.string().trim().toLowerCase().min(1).max(80);
const resolveQuerySchema = z.object({ by: z.enum(['slug', 'subdomain']).default('slug') });

storefrontRouter.get('/stores/:key', async (req, res) => {
  const key = keySchema.parse(req.params.key);
  const { by } = resolveQuerySchema.parse(req.query);
  const preview = req.get('x-theme-preview')?.slice(0, 1000);
  // A draft depends on who asks: never let a shared cache keep it.
  if (preview) res.set('Cache-Control', 'private, no-store');
  res.json({ data: await service.resolveStore(key, by, preview) });
});

// Used by the frontend proxy to route a custom domain to its store.
storefrontRouter.get('/domains/:host', async (req, res) => {
  const host = z.string().trim().toLowerCase().min(1).max(253).parse(req.params.host);
  const store = await prisma.store.findUnique({
    where: { customDomain: host },
    select: { subdomain: true },
  });
  if (!store) throw HttpError.notFound('No store uses this domain');
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ data: { subdomain: store.subdomain } });
});

/** Loads the store named by :slug. Closed stores answer 403 so the storefront shows its closed page. */
function loadPublicStore({ allowClosed = false } = {}): RequestHandler {
  return async (req, _res, next) => {
    const slug = keySchema.safeParse(req.params.slug);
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

function publicStore(req: Request): Store {
  if (!req.publicStore) throw HttpError.notFound('Store not found');
  return req.publicStore;
}

const slugParam = z.string().trim().min(1).max(160);

storefrontRouter.get('/:slug/sitemap', loadPublicStore(), async (req, res) => {
  res.json({ data: await service.getSitemap(publicStore(req)) });
});

storefrontRouter.get('/:slug/categories', loadPublicStore(), async (req, res) => {
  res.json({ data: await service.listCategories(publicStore(req).id) });
});

storefrontRouter.get('/:slug/products', loadPublicStore(), async (req, res) => {
  const query = storefrontProductQuerySchema.parse(req.query);
  res.json(await service.listProducts(publicStore(req).id, query));
});

storefrontRouter.get('/:slug/products/:productSlug', loadPublicStore(), async (req, res) => {
  const productSlug = slugParam.safeParse(req.params.productSlug);
  if (!productSlug.success) throw HttpError.notFound('Product not found');
  res.json({ data: await service.getProduct(publicStore(req).id, productSlug.data) });
});

storefrontRouter.get('/:slug/pages/:page', loadPublicStore(), (req, res) => {
  res.json({ data: service.getPage(publicStore(req), String(req.params.page)) });
});

storefrontRouter.post(
  '/:slug/cart/quote',
  loadPublicStore(),
  validateBody(cartQuoteSchema),
  async (req, res) => {
    res.json({ data: await service.quoteCart(publicStore(req), req.body as CartQuoteInput) });
  },
);

storefrontRouter.post(
  '/:slug/orders',
  orderRateLimit,
  loadPublicStore(),
  validateBody(checkoutSchema),
  async (req, res) => {
    const order = await service.placeOrder(publicStore(req), req.body as CheckoutInput);
    res.status(201).json({ data: order });
  },
);

// Card orders: back to the open Stripe payment page, e.g. after cancelling on it.
storefrontRouter.post(
  '/:slug/orders/:token/pay',
  orderRateLimit,
  loadPublicStore(),
  async (req, res) => {
    const token = z.uuid().safeParse(req.params.token);
    if (!token.success) throw HttpError.notFound('Order not found');
    res.json({
      data: { paymentUrl: await service.resumePayment(publicStore(req).id, token.data) },
    });
  },
);

// A confirmation stays readable even if the store closes later.
storefrontRouter.get(
  '/:slug/orders/:token',
  loadPublicStore({ allowClosed: true }),
  async (req, res) => {
    const token = z.uuid().safeParse(req.params.token);
    if (!token.success) throw HttpError.notFound('Order not found');
    res.json({ data: await service.getOrderConfirmation(publicStore(req).id, token.data) });
  },
);

// A page opened in the shop, or a ping while it stays open. Always answers
// 204: a visit that is not counted (bot, the owner browsing their own shop)
// is not an error for the shopper.
storefrontRouter.post(
  '/:slug/visits',
  visitRateLimit,
  loadPublicStore(),
  validateBody(visitSchema),
  async (req, res) => {
    const store = publicStore(req);
    const token: unknown = req.cookies?.[env.COOKIE_NAME];
    const session = typeof token === 'string' && token ? verifySession(token) : null;
    if (session?.sub !== store.ownerId) {
      await recordVisit(store.id, req.body as VisitInput, {
        ip: req.ip ?? '',
        userAgent: req.get('user-agent') ?? '',
        host: req.hostname || null,
      }).catch((err: unknown) => logger.warn({ err }, 'Could not record a visit'));
    }
    res.status(204).end();
  },
);
