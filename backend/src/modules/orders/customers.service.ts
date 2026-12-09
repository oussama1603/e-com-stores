import type {
  CustomerDetail,
  CustomerListQuery,
  CustomerSummary,
  OrderAddress,
  Paginated,
} from '@multistore/shared';
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';
import { paginated } from '../../utils/pagination.js';
import { customerKeySql, decodeCustomerId, encodeCustomerId } from './customer-key.js';
import { summarySelect, toOrderSummary } from './orders.service.js';

interface CustomerRow {
  key: string;
  name: string;
  email: string | null;
  phone: string | null;
  order_count: bigint;
  total_spent: Prisma.Decimal | null;
  first_order_at: Date;
  last_order_at: Date;
}

const SORT_SQL = {
  lastOrderAt: Prisma.sql`last_order_at`,
  totalSpent: Prisma.sql`total_spent`,
  orderCount: Prisma.sql`order_count`,
  name: Prisma.sql`LOWER(name)`,
} as const;

/** One row per customer of the store, with totals over their orders. */
const groupedSql = (storeId: string, search: string | undefined) => {
  const term = search?.trim();
  const like = term ? `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  return Prisma.sql`
    SELECT
      ${customerKeySql} AS key,
      (ARRAY_AGG(customer_name ORDER BY created_at DESC))[1] AS name,
      (ARRAY_AGG(customer_email ORDER BY created_at DESC) FILTER (WHERE customer_email IS NOT NULL AND customer_email <> ''))[1] AS email,
      (ARRAY_AGG(customer_phone ORDER BY created_at DESC) FILTER (WHERE customer_phone IS NOT NULL AND customer_phone <> ''))[1] AS phone,
      COUNT(*) AS order_count,
      COALESCE(SUM(total) FILTER (WHERE status <> 'CANCELLED'), 0) AS total_spent,
      MIN(created_at) AS first_order_at,
      MAX(created_at) AS last_order_at
    FROM orders
    WHERE store_id = ${storeId}
    GROUP BY 1
    ${
      like
        ? Prisma.sql`HAVING BOOL_OR(customer_name ILIKE ${like} OR customer_email ILIKE ${like} OR customer_phone ILIKE ${like})`
        : Prisma.empty
    }`;
};

function toCustomer(row: CustomerRow): CustomerSummary {
  return {
    id: encodeCustomerId(row.key),
    name: row.name,
    email: row.email,
    phone: row.phone,
    orderCount: Number(row.order_count),
    totalSpent: row.total_spent ? Number(row.total_spent.toString()) : 0,
    firstOrderAt: row.first_order_at.toISOString(),
    lastOrderAt: row.last_order_at.toISOString(),
  };
}

export async function listCustomers(
  storeId: string,
  query: CustomerListQuery,
): Promise<Paginated<CustomerSummary>> {
  const grouped = groupedSql(storeId, query.search);
  const direction = query.sortOrder === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  const [rows, countRows] = await Promise.all([
    prisma.$queryRaw<CustomerRow[]>`
      SELECT * FROM (${grouped}) c
      ORDER BY ${SORT_SQL[query.sortBy]} ${direction}, key ASC
      LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`,
    prisma.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*) AS n FROM (${grouped}) c`,
  ]);
  return paginated(rows.map(toCustomer), query.page, query.pageSize, Number(countRows[0]?.n ?? 0));
}

export async function getCustomer(storeId: string, customerId: string): Promise<CustomerDetail> {
  const key = decodeCustomerId(customerId);
  if (!key) throw HttpError.notFound('Customer not found');

  const rows = await prisma.$queryRaw<CustomerRow[]>`
    SELECT * FROM (${groupedSql(storeId, undefined)}) c WHERE key = ${key}`;
  const row = rows[0];
  if (!row) throw HttpError.notFound('Customer not found');

  const ids = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM orders WHERE store_id = ${storeId} AND ${customerKeySql} = ${key}
    ORDER BY created_at DESC LIMIT 100`;
  const orders = await prisma.order.findMany({
    where: { id: { in: ids.map((r) => r.id) } },
    select: { ...summarySelect, shippingAddress: true },
    orderBy: { createdAt: 'desc' },
  });

  const addresses: OrderAddress[] = [];
  const seen = new Set<string>();
  for (const order of orders) {
    const address = order.shippingAddress as unknown as OrderAddress;
    const signature = JSON.stringify(
      Object.entries(address)
        .filter(([, v]) => v)
        .map(([k, v]) => [k, String(v).trim().toLowerCase()])
        .sort(),
    );
    if (seen.has(signature)) continue;
    seen.add(signature);
    addresses.push(address);
  }

  const summary = toCustomer(row);
  const kept = orders.filter((o) => o.status !== 'CANCELLED').length;
  return {
    ...summary,
    currency: orders[0]?.currency ?? 'USD',
    addresses,
    orders: orders.map(toOrderSummary),
    averageOrder: kept > 0 ? Math.round((summary.totalSpent / kept) * 100) / 100 : 0,
  };
}
