import {
  storeListQuerySchema,
  type CreateStoreInput,
  type UpdateStoreInput,
} from '@multistore/shared';
import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/auth.js';
import { ownedStore } from '../../middleware/store-ownership.js';
import * as storesService from './stores.service.js';

export async function list(req: Request, res: Response): Promise<void> {
  const query = storeListQuerySchema.parse(req.query);
  res.json(await storesService.listStores(currentUser(req).id, query));
}

export async function create(req: Request, res: Response): Promise<void> {
  const store = await storesService.createStore(currentUser(req).id, req.body as CreateStoreInput);
  res.status(201).json({ data: store });
}

export async function get(req: Request, res: Response): Promise<void> {
  res.json({ data: await storesService.getStoreSummary(ownedStore(req).id) });
}

export async function update(req: Request, res: Response): Promise<void> {
  const store = await storesService.updateStore(ownedStore(req).id, req.body as UpdateStoreInput);
  res.json({ data: store });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await storesService.deleteStore(ownedStore(req).id);
  res.status(204).end();
}
