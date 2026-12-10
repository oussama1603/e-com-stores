import {
  ChevronLeft,
  FileSpreadsheet,
  Mail,
  MapPin,
  Phone,
  Printer,
  Receipt,
  Truck,
  User,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  addressLines,
  OrderStatusBadge,
  PAYMENT_STATUS_LABELS,
  PaymentMethodLabel,
} from '@/components/orders/OrderBadges';
import { OrderStatusActions } from '@/components/orders/OrderStatusActions';
import { buttonClasses } from '@/components/ui/Button';
import { formatMoney } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { getOrder } from '@/lib/orders';
import { getStore } from '@/lib/stores';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeId: string; orderId: string }>;
}) {
  const { storeId, orderId } = await params;
  const order = await getOrder(storeId, orderId);
  return { title: `Order #${order.orderNumber}` };
}

const dateTime = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});
const when = (iso: string) => `${dateTime.format(new Date(iso))} UTC`;

function Card({
  title,
  icon,
  children,
  index,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  index: number;
}) {
  return (
    <section
      style={stagger(index)}
      className="enter-up rounded-xl border border-slate-200 bg-white p-5 shadow-card"
    >
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span className="flex size-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600 [&>svg]:size-4">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ storeId: string; orderId: string }>;
}) {
  const { storeId, orderId } = await params;
  const [store, order] = await Promise.all([getStore(storeId), getOrder(storeId, orderId)]);
  const money = (value: number) => formatMoney(value, order.currency);
  const lastPayment = order.payments[0];

  return (
    <>
      <Link
        href={`/stores/${storeId}/orders`}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 no-underline hover:text-slate-800 hover:no-underline"
      >
        <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden />
        All orders
      </Link>

      <div className="enter-up mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="m-0 text-xl font-semibold tracking-tight text-slate-900">
              Order #{order.orderNumber}
            </h2>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="m-0 mt-1 text-sm text-slate-500">
            Placed {when(order.createdAt)}
            {order.updatedAt !== order.createdAt ? ` · Updated ${when(order.updatedAt)}` : ''}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <OrderStatusActions storeId={storeId} order={order} />
          <a
            href={`/stores/${storeId}/orders/${order.id}/invoice`}
            target="_blank"
            rel="noopener"
            className={buttonClasses({ variant: 'outline' }, 'no-underline hover:no-underline')}
          >
            <Printer className="size-4" aria-hidden />
            Invoice
          </a>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card title="Items" icon={<Receipt />} index={1}>
            <div className="-mx-5 overflow-x-auto overflow-y-hidden">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="border-y border-slate-100 bg-slate-50/70 text-xs tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-2.5 text-start font-medium">Product</th>
                    <th className="px-3 py-2.5 text-end font-medium">Price</th>
                    <th className="px-3 py-2.5 text-end font-medium">Qty</th>
                    <th className="px-5 py-2.5 text-end font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-5 py-3">
                        {item.productId ? (
                          <Link
                            href={`/stores/${storeId}/products/${item.productId}/edit`}
                            className="font-medium text-slate-900 no-underline hover:text-violet-700 hover:no-underline"
                            dir="auto"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-slate-900" dir="auto">
                            {item.name}
                            <span className="ms-2 text-xs font-normal text-slate-400">
                              (deleted)
                            </span>
                          </span>
                        )}
                        {item.variantLabel ? (
                          <p className="m-0 text-sm text-slate-600" dir="auto">
                            {item.variantLabel}
                          </p>
                        ) : null}
                        {item.sku ? (
                          <p className="m-0 text-xs text-slate-500">SKU {item.sku}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-end whitespace-nowrap text-slate-600 tabular-nums">
                        {money(item.unitPrice)}
                      </td>
                      <td className="px-3 py-3 text-end text-slate-600 tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="px-5 py-3 text-end font-medium whitespace-nowrap text-slate-900 tabular-nums">
                        {money(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-4 ms-auto grid max-w-xs grid-cols-2 gap-y-2 text-sm">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="m-0 text-end tabular-nums">{money(order.subtotal)}</dd>
              <dt className="text-slate-500">
                Delivery
                {order.shippingMethodName ? (
                  <span className="block text-xs" dir="auto">
                    {order.shippingMethodName}
                  </span>
                ) : null}
              </dt>
              <dd className="m-0 text-end tabular-nums">
                {order.shippingCost === 0 ? 'Free' : money(order.shippingCost)}
              </dd>
              <dt className="border-t border-slate-100 pt-2 font-semibold text-slate-900">Total</dt>
              <dd className="m-0 border-t border-slate-100 pt-2 text-end text-base font-semibold text-slate-900 tabular-nums">
                {money(order.total)}
              </dd>
            </dl>
          </Card>

          <Card title="Payment" icon={<Receipt />} index={2}>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <PaymentMethodLabel
                method={order.paymentMethod}
                className="font-medium text-slate-900"
              />
              {order.paymentMethod === 'CASH_ON_DELIVERY' ? (
                <span className="text-slate-500">
                  {order.status === 'PAID' || order.status === 'DELIVERED'
                    ? 'Collected'
                    : order.status === 'CANCELLED'
                      ? 'Not collected'
                      : `Collect ${money(order.total)} on delivery`}
                </span>
              ) : lastPayment ? (
                <span className="text-slate-500">{PAYMENT_STATUS_LABELS[lastPayment.status]}</span>
              ) : null}
            </div>
            {order.payments.length > 0 ? (
              <ul className="m-0 mt-4 space-y-2 border-t border-slate-100 p-0 pt-4 text-sm">
                {order.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex flex-wrap justify-between gap-2 text-slate-600"
                  >
                    <span>
                      {PAYMENT_STATUS_LABELS[payment.status]} · {money(payment.amount)}
                      {payment.reference ? (
                        <span className="ms-2 font-mono text-xs text-slate-400">
                          {payment.reference}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-slate-400">{when(payment.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer" icon={<User />} index={2}>
            <Link
              href={`/stores/${storeId}/customers/${order.customerId}`}
              className="font-semibold text-slate-900 no-underline hover:text-violet-700 hover:no-underline"
              dir="auto"
            >
              {order.customerName}
            </Link>
            <ul className="m-0 mt-3 space-y-2 p-0 text-sm text-slate-600">
              {order.customerEmail ? (
                <li className="flex items-center gap-2">
                  <Mail className="size-4 shrink-0 text-slate-400" aria-hidden />
                  <a
                    href={`mailto:${order.customerEmail}`}
                    className="truncate text-slate-600"
                    dir="ltr"
                  >
                    {order.customerEmail}
                  </a>
                </li>
              ) : null}
              {order.customerPhone ? (
                <li className="flex items-center gap-2">
                  <Phone className="size-4 shrink-0 text-slate-400" aria-hidden />
                  <a href={`tel:${order.customerPhone}`} className="text-slate-600" dir="ltr">
                    {order.customerPhone}
                  </a>
                </li>
              ) : null}
            </ul>
            <Link
              href={`/stores/${storeId}/customers/${order.customerId}`}
              className="mt-3 inline-block text-sm font-medium text-violet-700 no-underline hover:no-underline"
            >
              View all orders from this customer
            </Link>
          </Card>

          <Card title="Delivery" icon={<Truck />} index={3}>
            <div className="flex gap-2 text-sm text-slate-700">
              <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
              <address className="m-0 not-italic" dir="auto">
                {addressLines(order.shippingAddress).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </div>
            {order.shippingMethodName ? (
              <p className="m-0 mt-3 text-sm text-slate-500" dir="auto">
                {order.shippingMethodName}
              </p>
            ) : null}
          </Card>

          {store.orderSheet ? (
            <Card title="Google Sheet" icon={<FileSpreadsheet />} index={4}>
              <p className="m-0 text-sm text-slate-600">
                {order.sheetExportedAt
                  ? `Added to the sheet ${when(order.sheetExportedAt)}.`
                  : order.paymentMethod === 'CARD' && order.status === 'PENDING'
                    ? 'Will be added once the customer pays.'
                    : order.status === 'CANCELLED'
                      ? 'Not added to the sheet.'
                      : 'Waiting to be added to the sheet.'}
              </p>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
