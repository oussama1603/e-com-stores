import {
  customerListQuerySchema,
  orderListQuerySchema,
  updateOrderStatusSchema,
  type UpdateOrderStatusInput,
} from '@multistore/shared';
import { Router, type Request } from 'express';
import { ownedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import * as customers from './customers.service.js';
import * as orders from './orders.service.js';

/** Mounted at /api/stores/:storeId/orders, after requireAuth and loadOwnedStore. */
export const ordersRouter = Router({ mergeParams: true });

const orderId = (req: Request) => String(req.params.orderId);

ordersRouter.get('/', async (req, res) => {
  const query = orderListQuerySchema.parse(req.query);
  res.json(await orders.listOrders(ownedStore(req).id, query));
});

ordersRouter.get('/:orderId', async (req, res) => {
  res.json({ data: await orders.getOrder(ownedStore(req).id, orderId(req)) });
});

ordersRouter.patch('/:orderId/status', validateBody(updateOrderStatusSchema), async (req, res) => {
  const { status } = req.body as UpdateOrderStatusInput;
  res.json({ data: await orders.updateOrderStatus(ownedStore(req).id, orderId(req), status) });
});

/** Mounted at /api/stores/:storeId/customers. */
export const customersRouter = Router({ mergeParams: true });

customersRouter.get('/', async (req, res) => {
  const query = customerListQuerySchema.parse(req.query);
  res.json(await customers.listCustomers(ownedStore(req).id, query));
});

customersRouter.get('/:customerId', async (req, res) => {
  const id = String(req.params.customerId);
  res.json({ data: await customers.getCustomer(ownedStore(req).id, id) });
});
