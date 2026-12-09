import { interpolate, pluralize } from '@multistore/shared';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { OrderStatusBadge } from '@/components/storefront/account/OrderStatusBadge';
import { headingFont, sfButton, sfCard } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { fetchCustomerOrders, getStorefront } from '@/lib/storefront-api';
import { formatOrderDate, formatPrice, storeHref } from '@/lib/storefront-format';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.account.orders, robots: { index: false } };
}

export default async function AccountOrdersPage({ params, searchParams }: Props) {
  const { store, messages, basePath } = await getStorefront((await params).slug);
  const raw = Number((await searchParams).page);
  const page = Number.isInteger(raw) && raw > 0 ? raw : 1;
  const result = await fetchCustomerOrders(store, page);
  if (!result) redirect(storeHref(basePath, '/account/login'));
  const m = messages.account;
  const { data: orders, meta } = result;
  const href = (path: string) => storeHref(basePath, path);

  return (
    <section>
      <h2 className={cn(headingFont, 'text-xl font-semibold')}>{m.orders}</h2>

      {orders.length === 0 ? (
        <div className={cn(sfCard, 'enter-up mt-6 flex flex-col items-center p-10 text-center')}>
          <Package className="size-10 text-(--sf-muted)" aria-hidden />
          <p className="mt-4 text-(--sf-muted)">{m.noOrders}</p>
          <Link href={href('/products')} className={sfButton({}, 'mt-6')}>
            {m.startShopping}
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((order, index) => (
            <li
              key={order.orderNumber}
              style={stagger(index)}
              className={cn(sfCard, 'enter-up flex flex-wrap items-center gap-x-6 gap-y-3 p-5')}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold">
                    {interpolate(m.orderNumber, { number: order.orderNumber })}
                  </span>
                  <OrderStatusBadge status={order.status} messages={messages} />
                </div>
                <p className="mt-1 text-sm text-(--sf-muted)">
                  {interpolate(m.placedOn, {
                    date: formatOrderDate(order.createdAt, store.language),
                  })}
                  {' · '}
                  {pluralize(store.language, messages.cart.itemCount, order.itemCount)}
                </p>
              </div>
              <span className="font-semibold">
                {formatPrice(order.total, order.currency, store.language)}
              </span>
              <Link
                href={href(`/orders/${order.token}`)}
                className={sfButton({ variant: 'outline', size: 'sm' })}
              >
                {m.viewOrder}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {meta.totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-between gap-4 text-sm">
          {page > 1 ? (
            <Link
              href={`${href('/account')}?page=${page - 1}`}
              className={sfButton({ variant: 'outline', size: 'sm' })}
            >
              <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden />
              {messages.catalog.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-(--sf-muted)">
            {interpolate(messages.catalog.pageOf, { page, total: meta.totalPages })}
          </span>
          {page < meta.totalPages ? (
            <Link
              href={`${href('/account')}?page=${page + 1}`}
              className={sfButton({ variant: 'outline', size: 'sm' })}
            >
              {messages.catalog.next}
              <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}
