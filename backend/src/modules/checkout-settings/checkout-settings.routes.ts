import {
  idSchema,
  paymentSettingsSchema,
  shippingMethodInputSchema,
  shippingOrderSchema,
  wilayaPricesSchema,
  type PaymentSettingsInput,
  type ShippingMethodInput,
  type ShippingOrderInput,
  type WilayaPricesInput,
} from '@multistore/shared';
import { Router, type Request } from 'express';
import { ownedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../utils/http-error.js';
import * as service from './checkout-settings.service.js';

/**
 * Mounted at /api/stores/:storeId, after requireAuth and loadOwnedStore.
 *
 *   GET    /shipping-methods
 *   POST   /shipping-methods
 *   PUT    /shipping-methods/order        { ids } in the new order
 *   PUT    /shipping-methods/:methodId
 *   DELETE /shipping-methods/:methodId
 *   PUT    /payment-settings              { cashOnDelivery, stripe }
 *   PUT    /wilaya-delivery               { rates } for all 58 wilayas (DZD stores)
 */
export const checkoutSettingsRouter = Router({ mergeParams: true });

function methodId(req: Request): string {
  const id = idSchema.safeParse(req.params.methodId);
  if (!id.success) throw HttpError.notFound('Shipping method not found');
  return id.data;
}

checkoutSettingsRouter.get('/shipping-methods', async (req, res) => {
  res.json({ data: await service.listMethods(ownedStore(req).id) });
});

checkoutSettingsRouter.post(
  '/shipping-methods',
  validateBody(shippingMethodInputSchema),
  async (req, res) => {
    const method = await service.createMethod(ownedStore(req).id, req.body as ShippingMethodInput);
    res.status(201).json({ data: method });
  },
);

checkoutSettingsRouter.put(
  '/shipping-methods/order',
  validateBody(shippingOrderSchema),
  async (req, res) => {
    const { ids } = req.body as ShippingOrderInput;
    res.json({ data: await service.reorderMethods(ownedStore(req).id, ids) });
  },
);

checkoutSettingsRouter.put(
  '/shipping-methods/:methodId',
  validateBody(shippingMethodInputSchema),
  async (req, res) => {
    const method = await service.updateMethod(
      ownedStore(req).id,
      methodId(req),
      req.body as ShippingMethodInput,
    );
    res.json({ data: method });
  },
);

checkoutSettingsRouter.delete('/shipping-methods/:methodId', async (req, res) => {
  await service.deleteMethod(ownedStore(req).id, methodId(req));
  res.status(204).end();
});

checkoutSettingsRouter.put(
  '/payment-settings',
  validateBody(paymentSettingsSchema),
  async (req, res) => {
    const payments = await service.updatePayments(
      ownedStore(req),
      req.body as PaymentSettingsInput,
    );
    res.json({ data: payments });
  },
);

checkoutSettingsRouter.put(
  '/wilaya-delivery',
  validateBody(wilayaPricesSchema),
  async (req, res) => {
    const overrides = await service.updateWilayaPrices(
      ownedStore(req),
      req.body as WilayaPricesInput,
    );
    res.json({ data: overrides });
  },
);
