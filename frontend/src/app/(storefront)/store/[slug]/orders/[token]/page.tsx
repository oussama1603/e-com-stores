import { interpolate } from '@multistore/shared';
import { CircleCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { container, headingFont, sfButton, sfCard } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { fetchOrder, getStorefront } from '@/lib/storefront-api';
import { formatOrderDate, formatPrice, storeHref } from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.confirmation.title, robots: { index: false, follow: false } };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrderConfirmationPage({ params }: Props) {
  const { slug, token } = await params;
  const sf = await getStorefront(slug);
  if (sf.store.status === 'INACTIVE') return null;
  const { store, messages, basePath } = sf;
  if (!UUID.test(token)) notFound();

  const order = await fetchOrder(store, token);
  const m = messages.confirmation;
  const money = (amount: number) => formatPrice(amount, order.currency, store.language);
  const address = order.shippingAddress;
  const number = `#${order.orderNumber}`;

  return (
    <div className={cn(container, 'max-w-3xl py-12 sm:py-16')}>
      <div className="text-center">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CircleCheck className="size-7" aria-hidden />
        </div>
        <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>{m.title}</h1>
        <p className="mt-3 text-(--sf-muted)">{interpolate(m.body, { number })}</p>
        {order.customerPhone && !order.customerEmail ? (
          <p className="mt-1 text-sm text-(--sf-muted)">
            {interpolate(m.phoneNote, { phone: order.customerPhone })}
          </p>
        ) : order.customerEmail ? (
          <p className="mt-1 text-sm text-(--sf-muted)">
            {interpolate(m.emailNote, { email: order.customerEmail })}
          </p>
        ) : null}
      </div>

      <div className={cn(sfCard, 'enter-up mt-10 divide-y divide-(--sf-border)')}>
        <dl className="grid gap-5 p-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-(--sf-muted)">{m.orderNumber}</dt>
            <dd className="mt-1 font-semibold">{number}</dd>
          </div>
          <div>
            <dt className="text-(--sf-muted)">{m.date}</dt>
            <dd className="mt-1 font-medium">{formatOrderDate(order.createdAt, store.language)}</dd>
          </div>
          <div>
            <dt className="text-(--sf-muted)">{m.shippingTo}</dt>
            <dd className="mt-1 font-medium leading-relaxed">
              {[
                order.customerName,
                order.customerPhone,
                address.line1,
                address.line2,
                [address.postalCode, address.city, address.region].filter(Boolean).join(' '),
                address.wilaya,
                address.country,
              ]
                .filter(Boolean)
                .map((line, index) => (
                  <span key={index} className="block" dir="auto">
                    {line}
                  </span>
                ))}
            </dd>
          </div>
          <div className="space-y-5">
            {order.shippingMethodName && (
              <div>
                <dt className="text-(--sf-muted)">{m.shippingMethod}</dt>
                <dd className="mt-1 font-medium">{order.shippingMethodName}</dd>
              </div>
            )}
            <div>
              <dt className="text-(--sf-muted)">{m.payment}</dt>
              <dd className="mt-1 font-medium">
                {order.paymentMethod === 'CARD'
                  ? messages.checkout.card
                  : messages.checkout.cashOnDelivery}
              </dd>
            </div>
          </div>
        </dl>

        <div className="p-6">
          <h2 className={cn(headingFont, 'mb-4 text-base font-semibold')}>{m.items}</h2>
          <ul className="space-y-3 text-sm">
            {order.items.map((item, index) => (
              <li key={index} className="flex justify-between gap-4">
                <span>
                  {item.name} <span className="text-(--sf-muted)">x {item.quantity}</span>
                </span>
                <span className="font-medium">{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-(--sf-border) pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-(--sf-muted)">{messages.cart.subtotal}</dt>
              <dd>{money(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-(--sf-muted)">{messages.cart.shipping}</dt>
              <dd>
                {order.shippingCost === 0 ? messages.checkout.free : money(order.shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between pt-2 text-base font-semibold">
              <dt>{messages.cart.total}</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-10 text-center">
        <Link href={storeHref(basePath, '/products')} className={sfButton()}>
          {m.continue}
        </Link>
      </div>
    </div>
  );
}
