import type { AdminOrderSummary } from '@multistore/shared';
import Link from 'next/link';
import { OrderStatusBadge } from '@/components/orders/OrderBadges';
import { formatDate, formatMoney } from '@/lib/format';

/** The newest orders, linking to their pages. Shows the store when given. */
export function RecentOrders({
  orders,
  storeIdOf,
  storeNameOf,
}: {
  orders: AdminOrderSummary[];
  storeIdOf: (order: AdminOrderSummary) => string;
  storeNameOf?: (order: AdminOrderSummary) => string;
}) {
  if (orders.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">No orders yet.</p>;
  }
  return (
    <ul className="-mx-2 flex flex-col">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={`/stores/${storeIdOf(order)}/orders/${order.id}`}
            className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-inherit no-underline transition-colors hover:bg-slate-50 hover:no-underline"
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2 text-sm">
                <span className="font-semibold text-slate-900">#{order.orderNumber}</span>
                <span className="truncate text-slate-700" dir="auto">
                  {order.customerName}
                </span>
              </span>
              <span className="block truncate text-xs text-slate-500" dir="auto">
                {storeNameOf ? `${storeNameOf(order)} · ` : ''}
                {formatDate(order.createdAt)}
              </span>
            </span>
            <OrderStatusBadge status={order.status} className="hidden sm:inline-flex" />
            <span className="w-24 shrink-0 text-end text-sm font-medium text-slate-900 tabular-nums">
              {formatMoney(order.total, order.currency)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
