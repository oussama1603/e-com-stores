import { getLiveVisitors, getVisitorStats, ownerStores } from '../visits/visits.service.js';
import {
  createStoreSchema,
  customDomainSchema,
  statsQuerySchema,
  storeLogoSchema,
  updateStoreSchema,
  updateStoreSettingsSchema,
} from '@multistore/shared';
import { Router } from 'express';
import { loadOwnedStore, ownedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import { categoriesRouter } from '../categories/categories.routes.js';
import { checkoutSettingsRouter } from '../checkout-settings/checkout-settings.routes.js';
import { getPaymentCapabilities } from '../payments/payments.service.js';
import { designRouter } from '../design/design.routes.js';
import { getCapabilities } from '../design/design.service.js';
import { getSheetCapabilities } from '../order-sheets/order-sheets.service.js';
import { orderSheetsRouter } from '../order-sheets/order-sheets.routes.js';
import { customersRouter, ordersRouter } from '../orders/orders.routes.js';
import { productsRouter } from '../products/products.routes.js';
import { getOwnerStats, getStoreStats } from '../stats/stats.service.js';
import { currentUser, requireAuth } from '../../middleware/auth.js';
import { uploadsRouter } from '../uploads/uploads.routes.js';
import * as controller from './stores.controller.js';

export const storesRouter = Router();

storesRouter.use(requireAuth);

storesRouter.get('/', controller.list);
// What the AI designer can do on this server, for the Create Store form.
storesRouter.get('/design-capabilities', async (_req, res) => {
  res.json({ data: await getCapabilities() });
});
// Online payment providers this server is set up for, for the Shipping & payments tab.
storesRouter.get('/payment-capabilities', (_req, res) => {
  res.json({ data: getPaymentCapabilities() });
});
// Whether orders can be sent to Google Sheets, and the address owners share their sheet with.
storesRouter.get('/sheet-capabilities', (_req, res) => {
  res.json({ data: getSheetCapabilities() });
});
storesRouter.post('/', validateBody(createStoreSchema), controller.create);
// Dashboard figures across every store of the signed-in owner (?range=7d|30d|90d|12m).
storesRouter.get('/stats', async (req, res) => {
  const { range } = statsQuerySchema.parse(req.query);
  res.json({ data: await getOwnerStats(currentUser(req).id, range) });
});

// Visitors of every store of the owner, over a range and right now.
storesRouter.get('/visitors', async (req, res) => {
  const { range } = statsQuerySchema.parse(req.query);
  const stores = await ownerStores(currentUser(req).id);
  res.json({ data: await getVisitorStats(stores, range, { perStore: true }) });
});
storesRouter.get('/visitors/live', async (req, res) => {
  const stores = await ownerStores(currentUser(req).id);
  res.set('Cache-Control', 'no-store');
  res.json({ data: await getLiveVisitors(stores, { perStore: true }) });
});

storesRouter.get('/:storeId', loadOwnedStore, controller.get);
storesRouter.patch('/:storeId', loadOwnedStore, validateBody(updateStoreSchema), controller.update);
storesRouter.delete('/:storeId', loadOwnedStore, controller.remove);
// Contact details and footer pages.
storesRouter.patch(
  '/:storeId/settings',
  loadOwnedStore,
  validateBody(updateStoreSettingsSchema),
  controller.updateSettings,
);
storesRouter.put(
  '/:storeId/logo',
  loadOwnedStore,
  validateBody(storeLogoSchema),
  controller.setLogo,
);
storesRouter.delete('/:storeId/logo', loadOwnedStore, controller.removeLogo);
storesRouter.put(
  '/:storeId/domain',
  loadOwnedStore,
  validateBody(customDomainSchema),
  controller.setDomain,
);
// Dashboard figures of one store (?range=7d|30d|90d|12m).
storesRouter.get('/:storeId/stats', loadOwnedStore, async (req, res) => {
  const { range } = statsQuerySchema.parse(req.query);
  res.json({ data: await getStoreStats(ownedStore(req), range) });
});

// Visitors of one store, over a range and right now.
storesRouter.get('/:storeId/visitors', loadOwnedStore, async (req, res) => {
  const { range } = statsQuerySchema.parse(req.query);
  const store = ownedStore(req);
  res.json({ data: await getVisitorStats([store], range, { perStore: false }) });
});
storesRouter.get('/:storeId/visitors/live', loadOwnedStore, async (req, res) => {
  const store = ownedStore(req);
  res.set('Cache-Control', 'no-store');
  res.json({ data: await getLiveVisitors([store], { perStore: false }) });
});

// Everything below acts inside one store, so ownership is checked once here.
storesRouter.use('/:storeId/products', loadOwnedStore, productsRouter);
storesRouter.use('/:storeId/categories', loadOwnedStore, categoriesRouter);
storesRouter.use('/:storeId/uploads', loadOwnedStore, uploadsRouter);
storesRouter.use('/:storeId/design', loadOwnedStore, designRouter);
storesRouter.use('/:storeId/orders', loadOwnedStore, ordersRouter);
storesRouter.use('/:storeId/customers', loadOwnedStore, customersRouter);
storesRouter.use('/:storeId', loadOwnedStore, checkoutSettingsRouter, orderSheetsRouter);
