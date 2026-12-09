import {
  CalendarDays,
  ChevronLeft,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import {
  addressLines,
  OrderStatusBadge,
  PaymentMethodLabel,
} from '@/components/orders/OrderBadges';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { getCustomer } from '@/lib/orders';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeId: string; customerId: string }>;
}) {
  const { storeId, customerId } = await params;
  return { title: (await getCustomer(storeId, customerId)).name };
}

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ storeId: string; customerId: string }>;
}) {
  const { storeId, customerId } = await params;
  const customer = await getCustomer(storeId, customerId);
  const money = (value: number) => formatMoney(value, customer.currency);

  return (
    <>
      <Link
        href={`/stores/${storeId}/customers`}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 no-underline hover:text-slate-800 hover:no-underline"
      >
        <ChevronLeft className="size-4" aria-hidden />
        All customers
      </Link>

      <div className="enter-up mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card sm:flex-row sm:items-center">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-violet-700 text-xl font-semibold text-white">
          {customer.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2
            className="m-0 truncate text-xl font-semibold tracking-tight text-slate-900"
            dir="auto"
          >
            {customer.name}
          </h2>
          <ul className="m-0 mt-1 flex flex-wrap gap-x-5 gap-y-1 p-0 text-sm text-slate-600">
            {customer.email ? (
              <li className="flex items-center gap-1.5">
                <Mail className="size-4 text-slate-400" aria-hidden />
                <a href={`mailto:${customer.email}`} className="text-slate-600" dir="ltr">
                  {customer.email}
                </a>
              </li>
            ) : null}
            {customer.phone ? (
              <li className="flex items-center gap-1.5">
                <Phone className="size-4 text-slate-400" aria-hidden />
                <a href={`tel:${customer.phone}`} className="text-slate-600" dir="ltr">
                  {customer.phone}
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          style={stagger(0)}
          label="Orders"
          value={formatNumber(customer.orderCount)}
          icon={<ShoppingBag />}
        />
        <StatCard
          style={stagger(1)}
          label="Total spent"
          value={money(customer.totalSpent)}
          icon={<Wallet />}
          hint="Cancelled orders not counted"
        />
        <StatCard
          style={stagger(2)}
          label="Average order"
          value={money(customer.averageOrder)}
          icon={<TrendingUp />}
        />
        <StatCard
          style={stagger(3)}
          label="Customer since"
          value={formatDate(customer.firstOrderAt)}
          icon={<CalendarDays />}
          hint={`Last order ${formatDate(customer.lastOrderAt)}`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section
          className="enter-up overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
          style={stagger(4)}
        >
          <h3 className="m-0 border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-900">
            Orders
          </h3>
          <div className="overflow-x-auto overflow-y-hidden">
            <table className="w-full min-w-[520px] text-sm">
              <tbody className="divide-y divide-slate-100">
                {customer.orders.map((order) => (
                  <tr
                    key={order.id}
                    className="group relative transition-colors hover:bg-violet-50/40"
                  >
                    <td className="px-5 py-3 font-semibold">
                      <Link
                        href={`/stores/${storeId}/orders/${order.id}`}
                        className="text-slate-900 no-underline group-hover:text-violet-700 after:absolute after:inset-0 hover:no-underline"
                      >
                        #{order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="hidden px-3 py-3 text-slate-600 sm:table-cell">
                      <PaymentMethodLabel method={order.paymentMethod} />
                    </td>
                    <td className="px-3 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3 text-end font-semibold whitespace-nowrap text-slate-900 tabular-nums">
                      {formatMoney(order.total, order.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {customer.orderCount > customer.orders.length ? (
            <p className="m-0 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              Showing the {customer.orders.length} most recent orders.
            </p>
          ) : null}
        </section>

        <section
          className="enter-up rounded-xl border border-slate-200 bg-white p-5 shadow-card"
          style={stagger(5)}
        >
          <h3 className="mb-4 text-sm font-semibold text-slate-900">
            {customer.addresses.length === 1 ? 'Delivery address' : 'Delivery addresses'}
          </h3>
          <ul className="m-0 space-y-4 p-0">
            {customer.addresses.map((address, index) => (
              <li key={index} className="flex gap-2 text-sm text-slate-700">
                <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <address className="m-0 not-italic" dir="auto">
                  {addressLines(address).map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
