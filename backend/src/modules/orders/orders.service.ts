import {
  ORDER_STATUSES,
  nextOrderStatuses,
  type AdminOrder,
  type AdminOrderList,
  type AdminOrderSummary,
  type OrderAddress,
  type OrderListQuery,
  type OrderStatus,
  type OrderStatusCounts,
} from '@multistore/shared';
import { type Prisma } from '../../generated/prisma/client.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { getStripe } from '../../lib/stripe.js';
import { HttpError } from '../../utils/http-error.js';
import { buildMeta, toSkipTake } from '../../utils/pagination.js';
import { customerKeyOf, encodeCustomerId } from './customer-key.js';

const money = (value: Prisma.Decimal) => Number(value.toString());

export const summarySelect = {
  id: true,
  orderNumber: true,
  createdAt: true,
  status: true,
  paymentMethod: true,
  customerName: true,
  customerEmail: true,
  customerPhone: true,
  total: true,
  currency: true,
  items: { select: { quantity: true } },
} satisfies Prisma.OrderSelect;

type SummaryRow = Prisma.OrderGetPayload<{ select: typeof summarySelect }>;

export function toOrderSummary(row: SummaryRow): AdminOrderSummary {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    paymentMethod: row.paymentMethod,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    itemCount: row.items.reduce((sum, item) => sum + item.quantity, 0),
    total: money(row.total),
    currency: row.currency,
  };
}

function searchFilter(search: string | undefined): Prisma.OrderWhereInput {
  const term = search?.trim().replace(/^#/, '');
  if (!term) return {};
  const or: Prisma.OrderWhereInput[] = [
    { customerName: { contains: term, mode: 'insensitive' } },
    { customerEmail: { contains: term, mode: 'insensitive' } },
    { customerPhone: { contains: term } },
    { items: { some: { sku: { contains: term, mode: 'insensitive' } } } },
  ];
  if (/^\d{1,9}$/.test(term)) or.push({ orderNumber: Number(term) });
  return { OR: or };
}

export async function listOrders(storeId: string, query: OrderListQuery): Promise<AdminOrderList> {
  const base: Prisma.OrderWhereInput = {
    storeId,
    ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
    ...searchFilter(query.search),
  };
  const where: Prisma.OrderWhereInput = {
    ...base,
    ...(query.status ? { status: query.status } : {}),
  };

  const [rows, total, grouped] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      select: summarySelect,
      orderBy: [{ [query.sortBy]: query.sortOrder }, { id: 'asc' }],
      ...toSkipTake(query.page, query.pageSize),
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({
      by: ['status'],
      where: base,
      orderBy: { status: 'asc' },
      _count: { _all: true },
    }),
  ]);

  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as OrderStatusCounts;
  counts.all = 0;
  for (const group of grouped) {
    const n = (group._count as { _all: number })._all;
    counts[group.status] = n;
    counts.all += n;
  }

  return {
    data: rows.map(toOrderSummary),
    meta: buildMeta(query.page, query.pageSize, total),
    counts,
  };
}

const detailInclude = {
  items: { orderBy: { id: 'asc' } },
  payments: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.OrderInclude;

type DetailRow = Prisma.OrderGetPayload<{ include: typeof detailInclude }>;

function toAdminOrder(row: DetailRow): AdminOrder {
  return {
    ...toOrderSummary(row),
    updatedAt: row.updatedAt.toISOString(),
    customerId: encodeCustomerId(customerKeyOf(row.customerEmail, row.customerPhone)),
    shippingAddress: row.shippingAddress as unknown as OrderAddress,
    shippingMethodName: row.shippingMethodName,
    items: row.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.productName,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: money(item.unitPrice),
      lineTotal: money(item.lineTotal),
    })),
    subtotal: money(row.subtotal),
    shippingCost: money(row.shippingCost),
    payments: row.payments.map((payment) => ({
      id: payment.id,
      status: payment.status,
      amount: money(payment.amount),
      reference: payment.paymentRef,
      createdAt: payment.createdAt.toISOString(),
    })),
    sheetExportedAt: row.sheetExportedAt?.toISOString() ?? null,
    nextStatuses: nextOrderStatuses(row.status, row.paymentMethod),
  };
}

async function findOrder(storeId: string, orderId: string): Promise<DetailRow> {
  const row = await prisma.order.findFirst({
    where: { id: orderId, storeId },
    include: detailInclude,
  });
  if (!row) throw HttpError.notFound('Order not found');
  return row;
}

export async function getOrder(storeId: string, orderId: string): Promise<AdminOrder> {
  return toAdminOrder(await findOrder(storeId, orderId));
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'pending',
  PAID: 'paid',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

/**
 * Moves an order to another status, following nextOrderStatuses. Cancelling
 * puts the items back in stock and closes any open card payment page. The
 * update is conditional on the status we read, so two tabs changing the same
 * order cannot both apply (the second gets a 409 and reloads).
 */
export async function updateOrderStatus(
  storeId: string,
  orderId: string,
  status: OrderStatus,
): Promise<AdminOrder> {
  const order = await findOrder(storeId, orderId);
  if (order.status === status) return toAdminOrder(order);

  const allowed = nextOrderStatuses(order.status, order.paymentMethod);
  if (!allowed.includes(status)) {
    const hint =
      order.status === 'PENDING' && order.paymentMethod === 'CARD'
        ? ' Card orders become paid when the customer pays online.'
        : '';
    throw HttpError.badRequest(
      `A ${STATUS_LABEL[order.status]} order cannot be marked ${STATUS_LABEL[status]}.${hint}`,
    );
  }

  const openSessions: string[] = [];
  await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status },
    });
    if (updated.count === 0) {
      throw HttpError.conflict('This order was changed in the meantime. Reload and try again.');
    }
    if (status !== 'CANCELLED') return;

    for (const item of order.items) {
      if (!item.productId) continue;
      await tx.product.updateMany({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
    const pending = order.payments.filter((p) => p.status === 'PENDING');
    if (pending.length > 0) {
      await tx.payment.updateMany({
        where: { id: { in: pending.map((p) => p.id) } },
        data: { status: 'EXPIRED' },
      });
      openSessions.push(...pending.map((p) => p.externalId));
    }
  });

  // Close the payment pages so the customer cannot pay a cancelled order.
  const stripe = getStripe();
  for (const sessionId of stripe ? openSessions : []) {
    try {
      await stripe!.checkout.sessions.expire(sessionId);
    } catch (err) {
      logger.warn({ err, sessionId }, 'Could not close the Stripe payment page');
    }
  }

  return getOrder(storeId, orderId);
}
