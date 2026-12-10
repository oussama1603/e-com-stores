'use client';

import type { CartQuoteLine } from '@multistore/shared';
import { ArrowRight, Info, ShoppingBag, Trash2, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { Skeleton } from '@/components/ui/Skeleton';
import { cartLineKey, useCart, type CartLine } from './CartProvider';
import { ProductImage } from './ProductCard';
import { QuantityInput } from './QuantityInput';
import { useStorefront } from './StorefrontProvider';
import { useCartQuote } from './use-cart-quote';
import { container, headingFont, sfButton, sfCard } from './ui';

export function CartView() {
  const { messages, href, money, plural } = useStorefront();
  const { lines, ready, count, setQuantity, remove } = useCart();
  const { quote, loading, error, adjusted, refresh } = useCartQuote();

  if (!ready) return <CartSkeleton />;

  if (lines.length === 0) {
    return (
      <div className={cn(container, 'flex flex-col items-center py-24 text-center')}>
        <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-(--sf-primary-soft) text-(--sf-primary)">
          <ShoppingBag className="size-7" aria-hidden />
        </div>
        <h1 className={cn(headingFont, 'text-2xl font-semibold')}>{messages.cart.emptyTitle}</h1>
        <p className="mt-2 text-(--sf-muted)">{messages.cart.emptyBody}</p>
        <Link href={href('/products')} className={sfButton({}, 'mt-6')}>
          {messages.cart.continueShopping}
        </Link>
      </div>
    );
  }

  const quoted = new Map(quote?.lines.map((l) => [cartLineKey(l), l]));
  const canCheckout = Boolean(quote?.ready) && !loading && !error;

  return (
    <div className={cn(container, 'py-10 sm:py-12')}>
      <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>
        {messages.cart.title}
      </h1>
      <p className="mt-1 text-sm text-(--sf-muted)">{plural(messages.cart.itemCount, count)}</p>

      {adjusted && (
        <p className="mt-6 flex items-start gap-2 rounded-(--sf-radius) border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {messages.cart.adjusted}
        </p>
      )}
      {error && (
        <p className="mt-6 flex flex-wrap items-center gap-3 rounded-(--sf-radius) border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {messages.common.errorBody}
          <button
            type="button"
            onClick={refresh}
            className="cursor-pointer border-0 bg-transparent p-0 font-medium underline"
          >
            {messages.common.retry}
          </button>
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-(--sf-border) border-y border-(--sf-border)">
          {lines.map((line, index) => (
            <CartRow
              key={cartLineKey(line)}
              index={index}
              line={line}
              quoted={quoted.get(cartLineKey(line))}
              pricing={loading && !quote}
              onQuantity={(q) => setQuantity(cartLineKey(line), q)}
              onRemove={() => remove(cartLineKey(line))}
            />
          ))}
        </ul>

        <aside style={stagger(2)} className={cn(sfCard, 'enter-up h-fit p-6')}>
          <h2 className={cn(headingFont, 'text-lg font-semibold')}>
            {messages.checkout.orderSummary}
          </h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-(--sf-muted)">{messages.cart.subtotal}</dt>
              <dd className="font-medium">
                {quote ? money(quote.subtotal) : <Skeleton className="h-4 w-16" />}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-(--sf-muted)">{messages.cart.shipping}</dt>
              <dd className="text-end text-(--sf-muted)">{messages.cart.shippingAtCheckout}</dd>
            </div>
          </dl>
          <Link
            href={href('/checkout')}
            aria-disabled={!canCheckout}
            className={sfButton(
              { size: 'lg' },
              cn('mt-6 w-full', !canCheckout && 'pointer-events-none opacity-60'),
            )}
          >
            {messages.cart.checkout}
            <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
          </Link>
          <Link
            href={href('/products')}
            className="mt-4 block text-center text-sm font-medium text-(--sf-primary) no-underline hover:underline"
          >
            {messages.cart.continueShopping}
          </Link>
        </aside>
      </div>
    </div>
  );
}

function CartRow({
  index,
  line,
  quoted,
  pricing,
  onQuantity,
  onRemove,
}: {
  index: number;
  line: CartLine;
  quoted: CartQuoteLine | undefined;
  pricing: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { messages, href, money } = useStorefront();
  const unavailable = quoted?.status === 'unavailable';

  return (
    <li style={stagger(index)} className="enter-up flex gap-4 py-5">
      <Link href={href(`/products/${line.slug}`)} className="shrink-0">
        <ProductImage
          url={quoted?.imageUrl ?? line.imageUrl}
          alt={line.name}
          className={cn('size-24 rounded-(--sf-radius) sm:size-28', unavailable && 'opacity-50')}
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link
            href={href(`/products/${line.slug}`)}
            className="font-medium text-(--sf-text) no-underline hover:text-(--sf-primary) hover:no-underline"
          >
            {quoted?.name ?? line.name}
          </Link>
          {(quoted?.variantLabel ?? line.variantLabel) && (
            <p className="mt-0.5 text-sm text-(--sf-muted)">
              {quoted?.variantLabel ?? line.variantLabel}
            </p>
          )}
          <div className="mt-1 text-sm text-(--sf-muted)">
            {unavailable ? (
              <span className="font-medium text-red-600">{messages.cart.unavailable}</span>
            ) : quoted ? (
              money(quoted.unitPrice)
            ) : pricing ? (
              <Skeleton className="h-4 w-16" />
            ) : null}
          </div>
          <div className="mt-3 flex items-center gap-3">
            {!unavailable && (
              <QuantityInput
                size="sm"
                value={line.quantity}
                max={Math.max(quoted?.maxQuantity ?? 99, 1)}
                onChange={onQuantity}
              />
            )}
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-sm text-(--sf-muted) hover:text-red-600"
            >
              <Trash2 className="size-4" aria-hidden />
              {messages.cart.remove}
            </button>
          </div>
        </div>
        {quoted && !unavailable && (
          <p className="text-sm font-semibold sm:text-base">{money(quoted.lineTotal)}</p>
        )}
      </div>
    </li>
  );
}

function CartSkeleton() {
  return (
    <div className={cn(container, 'py-12')} aria-busy>
      <Skeleton className="h-8 w-48" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="size-24" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-56 w-full" />
      </div>
    </div>
  );
}
