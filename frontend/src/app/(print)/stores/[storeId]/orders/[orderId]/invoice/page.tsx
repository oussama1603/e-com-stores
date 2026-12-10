import type { Metadata } from 'next';
import { addressLines, ORDER_STATUS_LABELS } from '@/components/orders/OrderBadges';
import { PrintButton } from '@/components/orders/PrintButton';
import { formatMoney } from '@/lib/format';
import { getOrder } from '@/lib/orders';
import { requireUser } from '@/lib/session';
import { getStore } from '@/lib/stores';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeId: string; orderId: string }>;
}): Promise<Metadata> {
  const { storeId, orderId } = await params;
  const order = await getOrder(storeId, orderId);
  return { title: `Invoice ${order.orderNumber}` };
}

const dateFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

/**
 * A printable invoice for one order. It lives outside the admin layout so it
 * prints as a clean page; "Print or save as PDF" uses the browser's dialog.
 */
export default async function InvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string; orderId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const { storeId, orderId } = await params;
  const auto = (await searchParams).print === '1';
  const [store, order] = await Promise.all([getStore(storeId), getOrder(storeId, orderId)]);
  const money = (value: number) => formatMoney(value, order.currency);
  const contact = store.settings.contact;
  const rtl = store.language === 'ar';

  return (
    <div className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-3xl justify-end px-4 print:hidden">
        <PrintButton auto={auto} />
      </div>

      <article className="mx-auto max-w-3xl bg-white p-10 text-sm text-slate-800 shadow-lg print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 sm:flex-row">
          <div>
            {store.logoUrl ? (
              <img src={store.logoUrl} alt="" className="mb-3 h-12 w-auto object-contain" />
            ) : null}
            <p className="m-0 text-lg font-semibold text-slate-900" dir="auto">
              {store.name}
            </p>
            <div className="mt-1 space-y-0.5 text-slate-500">
              {contact.address ? (
                <p className="m-0 whitespace-pre-line" dir="auto">
                  {contact.address}
                </p>
              ) : null}
              {contact.email ? <p className="m-0">{contact.email}</p> : null}
              {contact.phone ? (
                <p className="m-0" dir="ltr">
                  {contact.phone}
                </p>
              ) : null}
            </div>
          </div>
          <div className="sm:text-end">
            <p className="m-0 text-3xl font-bold tracking-tight text-violet-700">INVOICE</p>
            <dl className="m-0 mt-3 grid grid-cols-[auto_auto] justify-start gap-x-4 gap-y-1 sm:justify-end">
              <dt className="text-slate-500">Invoice no.</dt>
              <dd className="m-0 font-medium">
                {store.slug.toUpperCase().slice(0, 6)}-{String(order.orderNumber).padStart(5, '0')}
              </dd>
              <dt className="text-slate-500">Order</dt>
              <dd className="m-0 font-medium">#{order.orderNumber}</dd>
              <dt className="text-slate-500">Date</dt>
              <dd className="m-0 font-medium">{dateFormatter.format(new Date(order.createdAt))}</dd>
              <dt className="text-slate-500">Status</dt>
              <dd className="m-0 font-medium">{ORDER_STATUS_LABELS[order.status]}</dd>
            </dl>
          </div>
        </header>

        <section className="grid gap-8 py-8 sm:grid-cols-2">
          <div>
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Bill to
            </h2>
            <p className="m-0 font-semibold text-slate-900" dir="auto">
              {order.customerName}
            </p>
            {order.customerEmail ? <p className="m-0">{order.customerEmail}</p> : null}
            {order.customerPhone ? (
              <p className="m-0" dir="ltr">
                {order.customerPhone}
              </p>
            ) : null}
          </div>
          <div>
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Deliver to
            </h2>
            <address className="m-0 not-italic" dir={rtl ? 'rtl' : 'auto'}>
              {addressLines(order.shippingAddress).map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          </div>
        </section>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-y border-slate-200 text-xs tracking-wider text-slate-500 uppercase">
              <th className="py-2.5 text-start font-semibold">Item</th>
              <th className="py-2.5 text-end font-semibold">Unit price</th>
              <th className="py-2.5 text-end font-semibold">Qty</th>
              <th className="py-2.5 text-end font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-slate-100">
                <td className="py-3 pe-4">
                  <span className="font-medium text-slate-900" dir="auto">
                    {item.name}
                  </span>
                  {item.variantLabel ? (
                    <span className="block text-sm text-slate-600" dir="auto">
                      {item.variantLabel}
                    </span>
                  ) : null}
                  {item.sku ? (
                    <span className="block text-xs text-slate-500">SKU {item.sku}</span>
                  ) : null}
                </td>
                <td className="py-3 text-end whitespace-nowrap tabular-nums">
                  {money(item.unitPrice)}
                </td>
                <td className="py-3 text-end tabular-nums">{item.quantity}</td>
                <td className="py-3 text-end whitespace-nowrap tabular-nums">
                  {money(item.lineTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ms-auto mt-6 grid max-w-xs grid-cols-2 gap-y-2">
          <dt className="text-slate-500">Subtotal</dt>
          <dd className="m-0 text-end tabular-nums">{money(order.subtotal)}</dd>
          <dt className="text-slate-500" dir="auto">
            Delivery{order.shippingMethodName ? ` (${order.shippingMethodName})` : ''}
          </dt>
          <dd className="m-0 text-end tabular-nums">
            {order.shippingCost === 0 ? 'Free' : money(order.shippingCost)}
          </dd>
          <dt className="border-t-2 border-slate-900 pt-2 text-base font-bold text-slate-900">
            Total
          </dt>
          <dd className="m-0 border-t-2 border-slate-900 pt-2 text-end text-base font-bold text-slate-900 tabular-nums">
            {money(order.total)}
          </dd>
        </dl>

        <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500">
          <p className="m-0">
            Payment:{' '}
            {order.paymentMethod === 'CARD'
              ? order.payments.some((p) => p.status === 'SUCCEEDED')
                ? 'paid by card.'
                : 'by card, not paid yet.'
              : order.status === 'PAID' || order.status === 'DELIVERED'
                ? 'cash on delivery, collected.'
                : 'cash on delivery, due when the order is delivered.'}
          </p>
          <p className="m-0 mt-1">Thank you for your order.</p>
        </footer>
      </article>
    </div>
  );
}
