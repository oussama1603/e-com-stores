import { productInputSchema, productListQuerySchema, type ProductInput } from '@multistore/shared';
import { Router, type Request } from 'express';
import { ownedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import * as service from './products.service.js';

/** Mounted at /api/stores/:storeId/products, after requireAuth and loadOwnedStore. */
export const productsRouter = Router({ mergeParams: true });

const productId = (req: Request) => String(req.params.productId);

productsRouter.get('/', async (req, res) => {
  const query = productListQuerySchema.parse(req.query);
  res.json(await service.listProducts(ownedStore(req).id, query));
});

productsRouter.post('/', validateBody(productInputSchema), async (req, res) => {
  const product = await service.createProduct(ownedStore(req).id, req.body as ProductInput);
  res.status(201).json({ data: product });
});

productsRouter.get('/:productId', async (req, res) => {
  res.json({ data: await service.getProduct(ownedStore(req).id, productId(req)) });
});

productsRouter.put('/:productId', validateBody(productInputSchema), async (req, res) => {
  const product = await service.updateProduct(
    ownedStore(req).id,
    productId(req),
    req.body as ProductInput,
  );
  res.json({ data: product });
});

productsRouter.delete('/:productId', async (req, res) => {
  await service.deleteProduct(ownedStore(req).id, productId(req));
  res.status(204).end();
});
