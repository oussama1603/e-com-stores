import { orderSheetInputSchema, type OrderSheetInput } from '@multistore/shared';
import { Router } from 'express';
import { validateBody } from '../../middleware/validate.js';
import { ownedStore } from '../../middleware/store-ownership.js';
import { connectStoreSheet, disconnectStoreSheet } from './order-sheets.service.js';

/** Mounted under /api/stores/:storeId, after the store ownership check. */
export const orderSheetsRouter = Router({ mergeParams: true });

orderSheetsRouter.put('/order-sheet', validateBody(orderSheetInputSchema), async (req, res) => {
  const sheet = await connectStoreSheet(ownedStore(req), (req.body as OrderSheetInput).url);
  res.json({ data: sheet });
});

orderSheetsRouter.delete('/order-sheet', async (req, res) => {
  await disconnectStoreSheet(ownedStore(req).id);
  res.status(204).end();
});
