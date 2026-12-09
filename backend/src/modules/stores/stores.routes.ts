import { createStoreSchema, updateStoreSchema } from '@multistore/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { loadOwnedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import { categoriesRouter } from '../categories/categories.routes.js';
import { designRouter } from '../design/design.routes.js';
import { getCapabilities } from '../design/design.service.js';
import { productsRouter } from '../products/products.routes.js';
import { uploadsRouter } from '../uploads/uploads.routes.js';
import * as controller from './stores.controller.js';

export const storesRouter = Router();

storesRouter.use(requireAuth);

storesRouter.get('/', controller.list);
// What the AI designer can do on this server, for the Create Store form.
storesRouter.get('/design-capabilities', async (_req, res) => {
  res.json({ data: await getCapabilities() });
});
storesRouter.post('/', validateBody(createStoreSchema), controller.create);

storesRouter.get('/:storeId', loadOwnedStore, controller.get);
storesRouter.patch('/:storeId', loadOwnedStore, validateBody(updateStoreSchema), controller.update);
storesRouter.delete('/:storeId', loadOwnedStore, controller.remove);

// Everything below acts inside one store, so ownership is checked once here.
storesRouter.use('/:storeId/products', loadOwnedStore, productsRouter);
storesRouter.use('/:storeId/categories', loadOwnedStore, categoriesRouter);
storesRouter.use('/:storeId/uploads', loadOwnedStore, uploadsRouter);
storesRouter.use('/:storeId/design', loadOwnedStore, designRouter);
