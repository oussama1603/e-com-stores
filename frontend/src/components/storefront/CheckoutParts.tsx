'use client';

import type { CartQuote, PlacedOrder, StorefrontPaymentMethod } from '@multistore/shared';
import { ArrowLeft, Banknote, CreditCard, Loader2, Lock, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import type { FormEventHandler, ReactNode } from 'react';
import { ApiError } from '@/lib/api-error';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { cartLineKey, useCart } from './CartProvider';
import { ProductImage } from './ProductCard';
import { useStorefront } from './StorefrontProvider';
import { container, headingFont, sfButton, sfCard } from './ui';
import type { StorefrontContextValue } from './StorefrontProvider';

/** Pieces shared by the standard and the wilaya checkout. */

export function CheckoutPanel({
  title,
  index = 0,
  children,
}: {
  title: string;
  /** Position among the panels, for the staggered entrance. */
  index?: number;
  children: ReactNode;
}) {
  return (
    <section style={stagger(index)} className={cn(sfCard, 'enter-up p-5 sm:p-6')}>
      <h2 className={cn(headingFont, 'mb-5 text-lg font-semibold')}>{title}</h2>
      {children}
    </section>
  );
}

export function CheckoutLayout({
  error,
  onSubmit,
  summary,
  children,
}: {
  error: string | null;
  onSubmit: FormEventHandler<HTMLFormElement>;
  summary: ReactNode;
  children: ReactNode;
}) {
  const { messages, href } = useStorefront();
  const m = messages.checkout;
  return (
    <div className={cn(container, 'py-10 sm:py-12')}>
      <Link
        href={href('/cart')}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-(--sf-muted) no-underline hover:text-(--sf-primary) hover:no-underline"
      >
        <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />
        {m.backToCart}
      </Link>
      <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>{m.title}</h1>

      <form noValidate onSubmit={onSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-(--sf-radius) border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}
          {children}
        </div>
        {summary}
      </form>
    </div>
  );
}

export function CheckoutSummary({
  quote,
  quoteError,
  refresh,
  submitting,
  disabled,
}: {
  quote: CartQuote | null;
  quoteError: boolean;
  refresh: () => void;
  submitting: boolean;
  disabled: boolean;
}) {
  const { messages, money } = useStorefront();
  const { lines } = useCart();
  const m = messages.checkout;
  return (
    <aside
      style={stagger(1)}
      className={cn(sfCard, 'enter-up h-fit p-5 sm:p-6 lg:sticky lg:top-24')}
    >
      <h2 className={cn(headingFont, 'text-lg font-semibold')}>{m.orderSummary}</h2>
      <ul className="mt-5 space-y-4">
        {lines.map((line) => {
          const q = quote?.lines.find((l) => cartLineKey(l) === cartLineKey(line));
          return (
            <li key={cartLineKey(line)} className="flex items-center gap-3">
              <div className="relative shrink-0">
                <ProductImage
                  url={q?.imageUrl ?? line.imageUrl}
                  alt=""
                  className="size-14 rounded-(--sf-radius)"
                />
                <span className="absolute -end-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-(--sf-text) px-1 text-[11px] font-semibold text-(--sf-surface)">
                  {line.quantity}
                </span>
              </div>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate">{q?.name ?? line.name}</span>
                {(q?.variantLabel ?? line.variantLabel) && (
                  <span className="block truncate text-xs text-(--sf-muted)">
                    {q?.variantLabel ?? line.variantLabel}
                  </span>
                )}
              </span>
              <span className="text-sm font-medium">
                {q ? (
                  q.status === 'unavailable' ? (
                    <span className="text-red-600">{messages.cart.unavailable}</span>
                  ) : (
                    money(q.lineTotal)
                  )
                ) : (
                  <Skeleton className="h-4 w-14" />
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-6 space-y-3 border-t border-(--sf-border) pt-5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-(--sf-muted)">{messages.cart.subtotal}</dt>
          <dd className="font-medium">{quote ? money(quote.subtotal) : '-'}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-(--sf-muted)">{messages.cart.shipping}</dt>
          <dd className="font-medium">
            {quote?.shipping
              ? quote.shipping.price === 0
                ? m.free
                : money(quote.shipping.price)
              : '-'}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-(--sf-border) pt-3 text-base">
          <dt className="font-semibold">{messages.cart.total}</dt>
          <dd className="font-semibold">{quote ? money(quote.total) : '-'}</dd>
        </div>
      </dl>
      {quoteError && (
        <p className="mt-4 text-sm text-red-600">
          {messages.common.errorBody}{' '}
          <button
            type="button"
            onClick={refresh}
            className="cursor-pointer border-0 bg-transparent p-0 font-medium underline"
          >
            {messages.common.retry}
          </button>
        </p>
      )}
      <button
        type="submit"
        disabled={submitting || disabled}
        className={sfButton({ size: 'lg' }, 'mt-6 w-full')}
      >
        {submitting ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <Lock className="size-4" aria-hidden />
        )}
        {submitting ? m.processing : m.placeOrder}
      </button>
    </aside>
  );
}

/** Payment methods this store offers, cash on delivery first. */
export function availablePayments(
  store: StorefrontContextValue['store'],
): StorefrontPaymentMethod[] {
  return [
    ...(store.payments.cashOnDelivery ? (['CASH_ON_DELIVERY'] as const) : []),
    ...(store.payments.card ? (['CARD'] as const) : []),
  ];
}

/** After an order is placed: card orders go to the Stripe page, others to the confirmation. */
export function goToOrder(
  order: PlacedOrder,
  href: (path: string) => string,
  push: (url: string) => void,
): void {
  if (order.paymentUrl) window.location.assign(order.paymentUrl);
  else push(href(`/orders/${order.token}`));
}

/** The message to show when placing an order failed. */
export function orderErrorMessage(
  error: unknown,
  m: StorefrontContextValue['messages']['checkout'],
): string {
  if (error instanceof ApiError && error.code === 'CART_CHANGED') return m.cartChanged;
  if (error instanceof ApiError && error.code === 'PAYMENT_UNAVAILABLE')
    return m.paymentUnavailable;
  return m.error;
}

/** Cash on delivery and card choices; a single option is shown as selected. */
export function PaymentOptions({
  value,
  onChange,
}: {
  value: StorefrontPaymentMethod;
  onChange: (method: StorefrontPaymentMethod) => void;
}) {
  const { store, messages } = useStorefront();
  const m = messages.checkout;
  const options = availablePayments(store);
  if (options.length === 0) {
    return <p className="text-sm text-(--sf-muted)">{m.noPayment}</p>;
  }
  const details = {
    CASH_ON_DELIVERY: { icon: Banknote, title: m.cashOnDelivery, hint: m.cashOnDeliveryHint },
    CARD: { icon: CreditCard, title: m.card, hint: m.cardHint },
  } as const;
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">{m.paymentSection}</legend>
      {options.map((method) => {
        const { icon: Icon, title, hint } = details[method];
        const selected = value === method;
        return (
          <label
            key={method}
            className={cn(
              'flex cursor-pointer items-start gap-3 rounded-(--sf-radius) border p-4 transition-colors',
              selected
                ? 'border-(--sf-primary) bg-(--sf-primary-soft)'
                : 'border-(--sf-border) hover:border-(--sf-primary)',
            )}
          >
            <input
              type="radio"
              name="paymentMethod"
              value={method}
              checked={selected}
              onChange={() => onChange(method)}
              className="mt-0.5 size-4 accent-(--sf-primary)"
            />
            <Icon className="size-5 shrink-0 text-(--sf-primary)" aria-hidden />
            <span>
              <span className="block text-sm font-medium">{title}</span>
              <span className="block text-sm text-(--sf-muted)">{hint}</span>
              {method === 'CARD' && selected && (
                <span className="mt-2 block text-xs text-(--sf-muted)" dir="auto">
                  {m.testModeHint}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
