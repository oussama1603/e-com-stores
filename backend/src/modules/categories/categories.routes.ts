import { categoryInputSchema, type CategoryInput } from '@multistore/shared';
import { Router } from 'express';
import { ownedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import * as service from './categories.service.js';

/** Mounted at /api/stores/:storeId/categories, after requireAuth and loadOwnedStore. */
export const categoriesRouter = Router({ mergeParams: true });

categoriesRouter.get('/', async (req, res) => {
  res.json({ data: await service.listCategories(ownedStore(req).id) });
});

categoriesRouter.post('/', validateBody(categoryInputSchema), async (req, res) => {
  const category = await service.createCategory(ownedStore(req).id, req.body as CategoryInput);
  res.status(201).json({ data: category });
});

categoriesRouter.delete('/:categoryId', async (req, res) => {
  await service.deleteCategory(ownedStore(req).id, String(req.params.categoryId));
  res.status(204).end();
});
