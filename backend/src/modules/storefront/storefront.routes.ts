import {
  cartQuoteSchema,
  checkoutSchema,
  storefrontProductQuerySchema,
  type CartQuoteInput,
  type CheckoutInput,
} from '@multistore/shared';
import { Router } from 'express';
import { z } from 'zod';
import { optionalCustomer } from '../../middleware/customer-auth.js';
import { orderRateLimit } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../utils/http-error.js';
import { customerAccountRouter } from '../customers/customers.routes.js';
import { loadPublicStore, publicStore, storeKeySchema } from './public-store.js';
import * as service from './storefront.service.js';

/**
 * Public storefront API, mounted at /api/storefront. No session is needed.
 *
 *   GET  /stores/:key?by=slug|subdomain   store, theme and checkout options
 *   GET  /:slug/categories
 *   GET  /:slug/products                  search, category, sort, inStock, page
 *   GET  /:slug/products/:productSlug     product and related products
 *   GET  /:slug/pages/:page               footer page text
 *   POST /:slug/cart/quote                current prices and stock for a cart
 *   POST /:slug/orders                    place an order
 *   GET  /:slug/orders/:token             order confirmation
 *   /:slug/account/...                    customer accounts (customers.routes.ts)
 */
export const storefrontRouter = Router();

const resolveQuerySchema = z.object({ by: z.enum(['slug', 'subdomain']).default('slug') });

storefrontRouter.get('/stores/:key', async (req, res) => {
  const key = storeKeySchema.parse(req.params.key);
  const { by } = resolveQuerySchema.parse(req.query);
  const preview = req.get('x-theme-preview')?.slice(0, 1000);
  // A draft depends on who asks: never let a shared cache keep it.
  if (preview) res.set('Cache-Control', 'private, no-store');
  res.json({ data: await service.resolveStore(key, by, preview) });
});

const slugParam = z.string().trim().min(1).max(160);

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
  optionalCustomer,
  validateBody(checkoutSchema),
  async (req, res) => {
    // Signed-in customers get the order in their history; guests check out as before.
    const order = await service.placeOrder(
      publicStore(req),
      req.body as CheckoutInput,
      req.customer?.id,
    );
    res.status(201).json({ data: order });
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

storefrontRouter.use('/:slug/account', loadPublicStore(), customerAccountRouter);
