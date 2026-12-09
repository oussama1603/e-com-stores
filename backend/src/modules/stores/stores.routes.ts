import { createStoreSchema, updateStoreSchema } from '@multistore/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { loadOwnedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import * as controller from './stores.controller.js';

export const storesRouter = Router();

storesRouter.use(requireAuth);

storesRouter.get('/', controller.list);
storesRouter.post('/', validateBody(createStoreSchema), controller.create);

storesRouter.get('/:storeId', loadOwnedStore, controller.get);
storesRouter.patch('/:storeId', loadOwnedStore, validateBody(updateStoreSchema), controller.update);
storesRouter.delete('/:storeId', loadOwnedStore, controller.remove);
