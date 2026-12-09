import {
  createStandardAddressSchema,
  createWilayaAddressSchema,
  customerLoginSchema,
  customerPasswordSchema,
  customerProfileSchema,
  customerRegisterSchema,
  idSchema,
  usesWilayaDelivery,
  type CustomerAddressInput,
  type CustomerLoginInput,
  type CustomerPasswordInput,
  type CustomerProfileInput,
  type CustomerRegisterInput,
} from '@multistore/shared';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { clearCustomerCookie, setCustomerCookie } from '../../lib/customer-cookie.js';
import { currentCustomer, requireCustomer } from '../../middleware/customer-auth.js';
import { customerAuthRateLimit } from '../../middleware/rate-limit.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../utils/http-error.js';
import { publicStore } from '../storefront/public-store.js';
import * as service from './customers.service.js';

/**
 * Customer accounts of one store, mounted at /api/storefront/:slug/account
 * after loadPublicStore.
 *
 *   POST   /register                  create an account and sign in
 *   POST   /login
 *   POST   /logout
 *   GET    /me                        the signed-in customer (401 for guests)
 *   PATCH  /me                        name and phone
 *   PUT    /password                  current and new password
 *   GET    /orders                    order history, newest first
 *   GET    /addresses
 *   POST   /addresses
 *   PUT    /addresses/:id
 *   POST   /addresses/:id/default
 *   DELETE /addresses/:id
 */
export const customerAccountRouter = Router({ mergeParams: true });

// Account answers depend on who asks: never let a shared cache keep them.
customerAccountRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

customerAccountRouter.post(
  '/register',
  customerAuthRateLimit,
  validateBody(customerRegisterSchema),
  async (req, res) => {
    const store = publicStore(req);
    const { customer, token } = await service.register(store.id, req.body as CustomerRegisterInput);
    setCustomerCookie(res, store.id, token);
    res.status(201).json({ data: customer });
  },
);

customerAccountRouter.post(
  '/login',
  customerAuthRateLimit,
  validateBody(customerLoginSchema),
  async (req, res) => {
    const store = publicStore(req);
    const { customer, token } = await service.login(store.id, req.body as CustomerLoginInput);
    setCustomerCookie(res, store.id, token);
    res.json({ data: customer });
  },
);

customerAccountRouter.post('/logout', (req, res) => {
  clearCustomerCookie(res, publicStore(req).id);
  res.status(204).end();
});

customerAccountRouter.get('/me', requireCustomer, async (req, res) => {
  res.json({ data: await service.getCustomer(currentCustomer(req).id) });
});

customerAccountRouter.patch(
  '/me',
  requireCustomer,
  validateBody(customerProfileSchema),
  async (req, res) => {
    const customer = await service.updateProfile(
      currentCustomer(req).id,
      req.body as CustomerProfileInput,
    );
    res.json({ data: customer });
  },
);

customerAccountRouter.put(
  '/password',
  customerAuthRateLimit,
  requireCustomer,
  validateBody(customerPasswordSchema),
  async (req, res) => {
    await service.changePassword(currentCustomer(req).id, req.body as CustomerPasswordInput);
    res.status(204).end();
  },
);

const ordersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(10).default(10),
});

customerAccountRouter.get('/orders', requireCustomer, async (req, res) => {
  const { page, pageSize } = ordersQuerySchema.parse(req.query);
  res.json(await service.listOrders(publicStore(req).id, currentCustomer(req).id, page, pageSize));
});

/** DZD stores save a wilaya address; every other store a street address. */
function parseAddress(req: Request): CustomerAddressInput {
  const schema = usesWilayaDelivery(publicStore(req).currency)
    ? createWilayaAddressSchema()
    : createStandardAddressSchema();
  return schema.parse(req.body ?? {});
}

function addressId(req: Request): string {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) throw HttpError.notFound('Address not found');
  return id.data;
}

customerAccountRouter.get('/addresses', requireCustomer, async (req, res) => {
  res.json({ data: await service.listAddresses(currentCustomer(req).id) });
});

customerAccountRouter.post('/addresses', requireCustomer, async (req, res) => {
  const address = await service.createAddress(currentCustomer(req).id, parseAddress(req));
  res.status(201).json({ data: address });
});

customerAccountRouter.put('/addresses/:id', requireCustomer, async (req, res) => {
  const address = await service.updateAddress(
    currentCustomer(req).id,
    addressId(req),
    parseAddress(req),
  );
  res.json({ data: address });
});

customerAccountRouter.post('/addresses/:id/default', requireCustomer, async (req, res) => {
  await service.setDefaultAddress(currentCustomer(req).id, addressId(req));
  res.status(204).end();
});

customerAccountRouter.delete('/addresses/:id', requireCustomer, async (req, res) => {
  await service.deleteAddress(currentCustomer(req).id, addressId(req));
  res.status(204).end();
});
