'use client';

import type { CartQuote, CustomerAddress, StorefrontCustomer } from '@multistore/shared';
import { ArrowLeft, Loader2, Lock, TriangleAlert, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { FormEventHandler, ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { useCart } from './CartProvider';
import { ProductImage } from './ProductCard';
import { useStorefront } from './StorefrontProvider';
import { addressLines } from './account/address-lines';
import { container, headingFont, sfButton, sfCard, sfInput } from './ui';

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
  account,
  children,
}: {
  account: CheckoutAccount;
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
      <div className="mt-2">
        <CheckoutAccountNote account={account} />
      </div>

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
          const q = quote?.lines.find((l) => l.productId === line.productId);
          return (
            <li key={line.productId} className="flex items-center gap-3">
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
              <span className="min-w-0 flex-1 truncate text-sm">{q?.name ?? line.name}</span>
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

/** What the checkout knows about a signed-in customer; null for guests. */
export type CheckoutAccount = {
  customer: StorefrontCustomer;
  addresses: CustomerAddress[];
} | null;

/** The default saved address, else the newest one. */
export function initialAddress(account: CheckoutAccount): CustomerAddress | null {
  return account?.addresses.find((a) => a.isDefault) ?? account?.addresses[0] ?? null;
}

/** "Signed in as ..." for customers, a sign-in link for guests. */
export function CheckoutAccountNote({ account }: { account: CheckoutAccount }) {
  const { messages, href, t } = useStorefront();
  const m = messages.account;
  return (
    <p className="flex items-center gap-2 text-sm text-(--sf-muted)">
      <UserRound className="size-4 shrink-0" aria-hidden />
      {account ? (
        t(m.signedInAs, { email: account.customer.email })
      ) : (
        <span>
          {m.checkoutSignIn}{' '}
          <Link
            href={`${href('/account/login')}?next=${encodeURIComponent('/checkout')}`}
            className="font-medium text-(--sf-primary)"
          >
            {m.signIn}
          </Link>
        </span>
      )}
    </p>
  );
}

/**
 * Lets a signed-in customer fill the address from their address book, and
 * offers to save a new one. Renders nothing for guests.
 */
export function SavedAddressPicker({
  account,
  value,
  onChange,
  save,
  onSaveChange,
}: {
  account: CheckoutAccount;
  /** A saved address id, or "new". */
  value: string;
  onChange: (id: string) => void;
  save: boolean;
  onSaveChange: (save: boolean) => void;
}) {
  const { store, messages } = useStorefront();
  const m = messages.account;
  if (!account) return null;
  return (
    <div className="mb-5 space-y-4">
      {account.addresses.length > 0 && (
        <div>
          <label htmlFor="checkout-saved-address" className="mb-1.5 block text-sm font-medium">
            {m.savedAddress}
          </label>
          <select
            id="checkout-saved-address"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={cn(sfInput, 'cursor-pointer')}
          >
            {account.addresses.map((address) => (
              <option key={address.id} value={address.id}>
                {addressLines(address, store.language).join(', ')}
              </option>
            ))}
            <option value="new">{m.newAddress}</option>
          </select>
        </div>
      )}
      {value === 'new' && (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={save}
            onChange={(e) => onSaveChange(e.target.checked)}
            className="size-4 accent-(--sf-primary)"
          />
          {m.saveAddress}
        </label>
      )}
    </div>
  );
}
