import { ORDER_STATUSES, type OrderStatus } from '@multistore/shared';
import { SearchX, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ORDER_STATUS_LABELS,
  OrderStatusBadge,
  PaymentMethodLabel,
} from '@/components/orders/OrderBadges';
import { OrdersToolbar } from '@/components/orders/OrdersToolbar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { SortHeader } from '@/components/ui/SortHeader';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { listOrders } from '@/lib/orders';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Orders' };

const PAGE_SIZE = 20;
const SORTS = ['createdAt', 'total', 'orderNumber'] as const;
type SortColumn = (typeof SORTS)[number];
type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? '';

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { storeId } = await params;
  const raw = await searchParams;
  const store = await getStore(storeId);

  const search = first(raw.search).slice(0, 100);
  const status = (ORDER_STATUSES as readonly string[]).includes(first(raw.status))
    ? (first(raw.status) as OrderStatus)
    : '';
  const payment = ['CASH_ON_DELIVERY', 'CARD'].includes(first(raw.payment))
    ? first(raw.payment)
    : '';
  const sort: SortColumn = (SORTS as readonly string[]).includes(first(raw.sort))
    ? (first(raw.sort) as SortColumn)
    : 'createdAt';
  const order = first(raw.order) === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(first(raw.page), 10) || 1);

  const apiParams = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
    sortBy: sort,
    sortOrder: order,
  });
  if (search) apiParams.set('search', search);
  if (status) apiParams.set('status', status);
  if (payment) apiParams.set('paymentMethod', payment);

  const { data: orders, meta, counts } = await listOrders(storeId, apiParams);

  const pathname = `/stores/${storeId}/orders`;
  const filterParams: Record<string, string> = {};
  if (search) filterParams.search = search;
  if (status) filterParams.status = status;
  if (payment) filterParams.payment = payment;
  const linkParams = { ...filterParams };
  if (sort !== 'createdAt' || order !== 'desc') Object.assign(linkParams, { sort, order });

  if (orders.length === 0 && page > 1 && meta.total > 0) {
    const p = new URLSearchParams(linkParams);
    if (meta.totalPages > 1) p.set('page', String(meta.totalPages));
    redirect(`${pathname}?${p.toString()}`);
  }

  if (counts.all === 0 && !search && !payment) {
    return (
      <EmptyState
        icon={<ShoppingBag />}
        title="No orders yet"
        description="When shoppers order from your storefront, their orders appear here. Share your store link to get the first one."
      />
    );
  }

  const tabHref = (value: string) => {
    const p = new URLSearchParams({ ...filterParams, status: value });
    if (!value) p.delete('status');
    const qs = p.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const tabs: { value: OrderStatus | ''; label: string; count: number }[] = [
    { value: '', label: 'All', count: counts.all },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s], count: counts[s] })),
  ];

  const sortProps = {
    currentSort: sort,
    currentOrder: order,
    pathname,
    baseParams: filterParams,
  } as const;
  const showPayment = store.settings.payments.stripe || payment !== '';

  return (
    <>
      <nav aria-label="Order status" className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = tab.value === status;
          return (
            <Link
              key={tab.label}
              href={tabHref(tab.value)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap no-underline transition-colors hover:no-underline',
                active
                  ? 'border-violet-600 bg-violet-600 text-white hover:text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900',
              )}
            >
              {tab.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs tabular-nums',
                  active ? 'bg-white/20' : 'bg-slate-100 text-slate-500',
                )}
              >
                {formatNumber(tab.count)}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="enter-up overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <OrdersToolbar showPayment={showPayment} />

        {orders.length === 0 ? (
          <div className="p-6">
            <EmptyState
              className="border-0"
              icon={<SearchX />}
              title="No orders match"
              description="Try another search term, status or payment method."
            />
          </div>
        ) : (
          <div className="overflow-x-auto overflow-y-hidden">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs tracking-wide uppercase">
                <tr>
                  <SortHeader
                    label="Order"
                    column="orderNumber"
                    defaultOrder="desc"
                    {...sortProps}
                  />
                  <SortHeader label="Date" column="createdAt" defaultOrder="desc" {...sortProps} />
                  <th scope="col" className="px-4 py-3 text-start font-medium text-slate-500">
                    Customer
                  </th>
                  <th
                    scope="col"
                    className="hidden px-4 py-3 text-start font-medium text-slate-500 lg:table-cell"
                  >
                    Payment
                  </th>
                  <th scope="col" className="px-4 py-3 text-start font-medium text-slate-500">
                    Status
                  </th>
                  <SortHeader
                    label="Total"
                    column="total"
                    align="end"
                    defaultOrder="desc"
                    {...sortProps}
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o, index) => {
                  const href = `${pathname}/${o.id}`;
                  return (
                    <tr
                      key={o.id}
                      style={stagger(index)}
                      className="enter-up group relative transition-colors duration-150 hover:bg-violet-50/40"
                    >
                      <td className="px-4 py-3 font-semibold whitespace-nowrap">
                        <Link
                          href={href}
                          className="text-slate-900 no-underline group-hover:text-violet-700 after:absolute after:inset-0 hover:no-underline"
                        >
                          #{o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatDate(o.createdAt)}
                        <span className="ms-1.5 text-xs text-slate-400">
                          {timeFormatter.format(new Date(o.createdAt))}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="m-0 max-w-56 truncate font-medium text-slate-900" dir="auto">
                          {o.customerName}
                        </p>
                        <p className="m-0 max-w-56 truncate text-xs text-slate-500" dir="ltr">
                          {o.customerEmail ?? o.customerPhone}
                        </p>
                      </td>
                      <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">
                        <PaymentMethodLabel method={o.paymentMethod} />
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap tabular-nums">
                        <p className="m-0 font-semibold text-slate-900">
                          {formatMoney(o.total, o.currency)}
                        </p>
                        <p className="m-0 text-xs text-slate-500">
                          {o.itemCount} {o.itemCount === 1 ? 'item' : 'items'}
                        </p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {orders.length > 0 ? (
          <div className="border-t border-slate-100 px-4 py-3">
            <Pagination
              meta={meta}
              pathname={pathname}
              baseParams={linkParams}
              itemLabel={['order', 'orders']}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
