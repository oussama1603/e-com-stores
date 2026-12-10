/**
 * Dashboard statistics for one store and for all stores of an owner.
 *
 * Revenue counts every order except cancelled ones and card orders still
 * waiting for payment. Days, weeks (starting Monday) and months are in UTC.
 * Orders of the range are aggregated in memory: a range holds at most a year
 * of one owner's orders, and this keeps the bucketing in one readable place.
 */
import {
  getStatsRange,
  ORDER_STATUSES,
  type LowStockProduct,
  type OrderStatus,
  type OwnerStats,
  type SalesPoint,
  type SalesTotals,
  type StatsGranularity,
  type StatsRange,
  type StoreStats,
  type StorefrontPaymentMethod,
  type TopProduct,
} from '@multistore/shared';
import { env } from '../../config/env.js';
import { Prisma, type Store } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { summarySelect, toOrderSummary } from '../orders/orders.service.js';

const DAY = 86_400_000;
const toCents = (value: Prisma.Decimal) => Math.round(Number(value.toString()) * 100);
const fromCents = (cents: number) => Math.round(cents) / 100;

/** Orders that count as sales. */
const countedOrder = {
  status: { not: 'CANCELLED' },
  NOT: { paymentMethod: 'CARD', status: 'PENDING' },
} satisfies Prisma.OrderWhereInput;

/** Orders the owner still has to act on: placed (cash) or paid, not shipped yet. */
const toFulfilOrder = {
  OR: [{ status: 'PAID' }, { status: 'PENDING', paymentMethod: 'CASH_ON_DELIVERY' }],
} satisfies Prisma.OrderWhereInput;

function isCounted(o: { status: OrderStatus; paymentMethod: StorefrontPaymentMethod }): boolean {
  return o.status !== 'CANCELLED' && !(o.paymentMethod === 'CARD' && o.status === 'PENDING');
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Start of the bucket that holds `date`. */
function bucketStart(date: Date, granularity: StatsGranularity): Date {
  const day = startOfUtcDay(date);
  if (granularity === 'day') return day;
  if (granularity === 'week') {
    const sinceMonday = (day.getUTCDay() + 6) % 7;
    return new Date(day.getTime() - sinceMonday * DAY);
  }
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));
}

function addBuckets(date: Date, granularity: StatsGranularity, n: number): Date {
  if (granularity === 'day') return new Date(date.getTime() + n * DAY);
  if (granularity === 'week') return new Date(date.getTime() + n * 7 * DAY);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1));
}

const dateKey = (date: Date) => date.toISOString().slice(0, 10);

interface Window {
  range: StatsRange;
  granularity: StatsGranularity;
  /** First bucket of the chart. */
  from: Date;
  /** Start of the previous period of the same length. */
  previousFrom: Date;
  buckets: Date[];
}

function statsWindow(rangeKey: StatsRange, now = new Date()): Window {
  const range = getStatsRange(rangeKey);
  const { granularity } = range;
  const count =
    granularity === 'day' ? range.days : granularity === 'week' ? Math.ceil(range.days / 7) : 12;
  const last = bucketStart(now, granularity);
  const from = addBuckets(last, granularity, -(count - 1));
  const buckets = Array.from({ length: count }, (_, i) => addBuckets(from, granularity, i));
  const previousFrom = new Date(from.getTime() - (now.getTime() - from.getTime()));
  return { range: range.key, granularity, from, previousFrom, buckets };
}

interface OrderRow {
  storeId: string;
  createdAt: Date;
  total: Prisma.Decimal;
  status: OrderStatus;
  paymentMethod: StorefrontPaymentMethod;
  currency: string;
  items: { quantity: number }[];
}

const orderRowSelect = {
  storeId: true,
  createdAt: true,
  total: true,
  status: true,
  paymentMethod: true,
  currency: true,
  items: { select: { quantity: true } },
} satisfies Prisma.OrderSelect;

function emptySeries(window: Window): Map<string, { cents: number; orders: number }> {
  return new Map(window.buckets.map((b) => [dateKey(b), { cents: 0, orders: 0 }]));
}

function toSeries(map: Map<string, { cents: number; orders: number }>): SalesPoint[] {
  return [...map].map(([date, v]) => ({ date, revenue: fromCents(v.cents), orders: v.orders }));
}

/** Totals of counted orders; revenue only from orders in `currency` when given. */
function totalsOf(rows: OrderRow[], currency?: string): SalesTotals {
  let orders = 0;
  let cents = 0;
  let pricedOrders = 0;
  let itemsSold = 0;
  for (const row of rows) {
    if (!isCounted(row)) continue;
    orders += 1;
    itemsSold += row.items.reduce((sum, i) => sum + i.quantity, 0);
    if (!currency || row.currency === currency) {
      cents += toCents(row.total);
      pricedOrders += 1;
    }
  }
  return {
    orders,
    revenue: fromCents(cents),
    averageOrder: pricedOrders ? fromCents(cents / pricedOrders) : 0,
    itemsSold,
  };
}

async function lowStockProducts(storeId: string): Promise<LowStockProduct[]> {
  const rows = await prisma.product.findMany({
    where: { storeId, status: 'ACTIVE', stock: { lte: env.LOW_STOCK_THRESHOLD } },
    orderBy: [{ stock: 'asc' }, { name: 'asc' }],
    take: 6,
    select: {
      id: true,
      name: true,
      sku: true,
      stock: true,
      images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
    },
  });
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    stock: p.stock,
    imageUrl: p.images[0]?.url ?? null,
  }));
}

async function topProducts(store: Store, window: Window): Promise<TopProduct[]> {
  const groups = await prisma.orderItem.groupBy({
    by: ['productId', 'productName'],
    where: {
      order: {
        storeId: store.id,
        currency: store.currency,
        createdAt: { gte: window.from },
        ...countedOrder,
      },
    },
    _sum: { quantity: true, lineTotal: true },
  });
  // A renamed product appears under several names: keep one line per product.
  const merged = new Map<string, TopProduct & { cents: number }>();
  for (const g of groups) {
    const key = g.productId ?? `name:${g.productName}`;
    const quantity = g._sum.quantity ?? 0;
    const cents = g._sum.lineTotal ? toCents(g._sum.lineTotal) : 0;
    const current = merged.get(key);
    if (current) {
      current.quantity += quantity;
      current.cents += cents;
    } else {
      merged.set(key, { productId: g.productId, name: g.productName, quantity, revenue: 0, cents });
    }
  }
  return [...merged.values()]
    .sort((a, b) => b.cents - a.cents || b.quantity - a.quantity)
    .slice(0, 5)
    .map(({ cents, ...p }) => ({ ...p, revenue: fromCents(cents) }));
}

export async function getStoreStats(store: Store, rangeKey: StatsRange): Promise<StoreStats> {
  const window = statsWindow(rangeKey);

  const [rows, top, lowStock, toFulfil, recent] = await Promise.all([
    prisma.order.findMany({
      where: { storeId: store.id, createdAt: { gte: window.previousFrom } },
      select: orderRowSelect,
    }),
    topProducts(store, window),
    lowStockProducts(store.id),
    prisma.order.count({ where: { storeId: store.id, ...toFulfilOrder } }),
    prisma.order.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: summarySelect,
    }),
  ]);

  const current = rows.filter((r) => r.createdAt >= window.from);
  const previous = rows.filter((r) => r.createdAt < window.from);

  const series = emptySeries(window);
  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<
    OrderStatus,
    number
  >;
  const payments: Record<StorefrontPaymentMethod, { orders: number; cents: number }> = {
    CASH_ON_DELIVERY: { orders: 0, cents: 0 },
    CARD: { orders: 0, cents: 0 },
  };
  let otherCurrencyOrders = 0;

  for (const row of current) {
    statusCounts[row.status] += 1;
    if (!isCounted(row)) continue;
    if (row.currency !== store.currency) {
      otherCurrencyOrders += 1;
      continue;
    }
    const cents = toCents(row.total);
    const bucket = series.get(dateKey(bucketStart(row.createdAt, window.granularity)));
    if (bucket) {
      bucket.cents += cents;
      bucket.orders += 1;
    }
    payments[row.paymentMethod].orders += 1;
    payments[row.paymentMethod].cents += cents;
  }

  return {
    range: window.range,
    granularity: window.granularity,
    currency: store.currency,
    totals: totalsOf(current, store.currency),
    previous: totalsOf(previous, store.currency),
    series: toSeries(series),
    statusCounts,
    payments: {
      CASH_ON_DELIVERY: {
        orders: payments.CASH_ON_DELIVERY.orders,
        revenue: fromCents(payments.CASH_ON_DELIVERY.cents),
      },
      CARD: { orders: payments.CARD.orders, revenue: fromCents(payments.CARD.cents) },
    },
    topProducts: top,
    lowStock,
    lowStockThreshold: env.LOW_STOCK_THRESHOLD,
    toFulfil,
    recentOrders: recent.map(toOrderSummary),
    otherCurrencyOrders,
  };
}

export async function getOwnerStats(ownerId: string, rangeKey: StatsRange): Promise<OwnerStats> {
  const window = statsWindow(rangeKey);

  const [stores, rows, lowStockGroups, toFulfilGroups, recent] = await Promise.all([
    prisma.store.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true, slug: true, status: true, currency: true },
    }),
    prisma.order.findMany({
      where: { store: { ownerId }, createdAt: { gte: window.previousFrom } },
      select: orderRowSelect,
    }),
    prisma.product.groupBy({
      by: ['storeId'],
      where: { store: { ownerId }, status: 'ACTIVE', stock: { lte: env.LOW_STOCK_THRESHOLD } },
      _count: { _all: true },
    }),
    prisma.order.groupBy({
      by: ['storeId'],
      where: { store: { ownerId }, ...toFulfilOrder },
      _count: { _all: true },
    }),
    prisma.order.findMany({
      where: { store: { ownerId } },
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { ...summarySelect, store: { select: { id: true, name: true } } },
    }),
  ]);

  const current = rows.filter((r) => r.createdAt >= window.from);
  const previous = rows.filter((r) => r.createdAt < window.from);
  const lowStockBy = new Map(lowStockGroups.map((g) => [g.storeId, g._count._all]));
  const toFulfilBy = new Map(toFulfilGroups.map((g) => [g.storeId, g._count._all]));

  const series = emptySeries(window);
  for (const row of current) {
    if (!isCounted(row)) continue;
    const bucket = series.get(dateKey(bucketStart(row.createdAt, window.granularity)));
    if (bucket) bucket.orders += 1;
  }

  const byCurrency = new Map<string, { cents: number; previousCents: number }>();
  for (const [list, key] of [
    [current, 'cents'],
    [previous, 'previousCents'],
  ] as const) {
    for (const row of list) {
      if (!isCounted(row)) continue;
      const entry = byCurrency.get(row.currency) ?? { cents: 0, previousCents: 0 };
      entry[key] += toCents(row.total);
      byCurrency.set(row.currency, entry);
    }
  }

  const storeRows = stores.map((store) => {
    const mine = current.filter((r) => r.storeId === store.id);
    const before = previous.filter((r) => r.storeId === store.id);
    return {
      ...store,
      orders: totalsOf(mine).orders,
      revenue: totalsOf(mine, store.currency).revenue,
      previousRevenue: totalsOf(before, store.currency).revenue,
      lowStock: lowStockBy.get(store.id) ?? 0,
      toFulfil: toFulfilBy.get(store.id) ?? 0,
    };
  });

  const totals = totalsOf(current);
  const previousTotals = totalsOf(previous);

  return {
    range: window.range,
    granularity: window.granularity,
    revenueByCurrency: [...byCurrency]
      .map(([currency, v]) => ({
        currency,
        revenue: fromCents(v.cents),
        previousRevenue: fromCents(v.previousCents),
      }))
      .sort((a, b) => b.revenue - a.revenue),
    totals: {
      orders: totals.orders,
      itemsSold: totals.itemsSold,
      toFulfil: storeRows.reduce((sum, s) => sum + s.toFulfil, 0),
      lowStock: storeRows.reduce((sum, s) => sum + s.lowStock, 0),
    },
    previous: { orders: previousTotals.orders, itemsSold: previousTotals.itemsSold },
    activeStores: stores.filter((s) => s.status === 'ACTIVE').length,
    totalStores: stores.length,
    series: toSeries(series),
    stores: storeRows.sort((a, b) => b.orders - a.orders || a.name.localeCompare(b.name)),
    recentOrders: recent.map(({ store, ...row }) => ({
      ...toOrderSummary(row),
      storeId: store.id,
      storeName: store.name,
    })),
  };
}
