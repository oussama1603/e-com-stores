'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createCheckoutSchema, interpolate } from '@multistore/shared';
import { ArrowLeft, Banknote, Loader2, Lock, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useForm, type FieldError, type UseFormRegisterReturn } from 'react-hook-form';
import type { z } from 'zod';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { storefrontClient } from '@/lib/storefront-client';
import { useCart } from './CartProvider';
import { ProductImage } from './ProductCard';
import { useStorefront } from './StorefrontProvider';
import { useCartQuote } from './use-cart-quote';
import { container, headingFont, sfButton, sfCard, sfInput } from './ui';

function Field({
  id,
  label,
  error,
  registration,
  type = 'text',
  autoComplete,
  className,
  dir,
}: {
  id: string;
  label: string;
  error?: FieldError;
  registration: UseFormRegisterReturn;
  type?: string;
  autoComplete?: string;
  className?: string;
  dir?: 'ltr';
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        dir={dir}
        className={cn(sfInput, dir && 'text-start')}
        {...registration}
      />
      {error?.message && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error.message}
        </p>
      )}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={cn(sfCard, 'p-5 sm:p-6')}>
      <h2 className={cn(headingFont, 'mb-5 text-lg font-semibold')}>{title}</h2>
      {children}
    </section>
  );
}

export function CheckoutForm() {
  const { store, messages, href, money } = useStorefront();
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const m = messages.checkout;

  const schema = useMemo(
    () => createCheckoutSchema(messages.validation).omit({ items: true }),
    [messages.validation],
  );
  type FormInput = z.input<typeof schema>;
  type FormOutput = z.output<typeof schema>;

  const methods = store.shippingMethods;
  const payments = store.payments.cashOnDelivery ? (['CASH_ON_DELIVERY'] as const) : [];

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      shippingMethodId: methods[0]?.id ?? '',
      paymentMethod: 'CASH_ON_DELIVERY',
      customer: { name: '', email: '', phone: '' },
      address: { line1: '', line2: '', city: '', region: '', postalCode: '', country: '' },
    },
  });

  const shippingMethodId = watch('shippingMethodId');
  const {
    quote,
    loading,
    error: quoteError,
    refresh,
  } = useCartQuote(shippingMethodId || undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);

  // An empty cart has nothing to check out (unless the order was just placed).
  useEffect(() => {
    if (ready && lines.length === 0 && !placed) router.replace(href('/cart'));
  }, [ready, lines.length, placed, router, href]);

  if (!ready || placed || lines.length === 0) {
    return (
      <div className={cn(container, 'flex justify-center py-24')}>
        <Loader2
          className="size-8 animate-spin text-(--sf-primary)"
          aria-label={messages.common.loading}
        />
      </div>
    );
  }

  const unavailable = methods.length === 0 || payments.length === 0;

  const onSubmit = async (values: FormOutput) => {
    setFormError(null);
    try {
      const order = await storefrontClient.placeOrder(store.slug, {
        ...values,
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      });
      setPlaced(true);
      clear();
      router.push(href(`/orders/${order.token}`));
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CART_CHANGED') {
        setFormError(m.cartChanged);
        void refresh();
      } else {
        setFormError(m.error);
      }
    }
  };

  const fieldId = (name: string) => `checkout-${name}`;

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

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]"
      >
        <div className="space-y-6">
          {formError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-(--sf-radius) border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {formError}
            </p>
          )}

          <Panel title={m.contactSection}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id={fieldId('name')}
                label={m.fullName}
                autoComplete="name"
                registration={register('customer.name')}
                error={errors.customer?.name}
                className="sm:col-span-2"
              />
              <Field
                id={fieldId('email')}
                label={m.email}
                type="email"
                autoComplete="email"
                dir="ltr"
                registration={register('customer.email')}
                error={errors.customer?.email}
              />
              <Field
                id={fieldId('phone')}
                label={m.phone}
                type="tel"
                autoComplete="tel"
                dir="ltr"
                registration={register('customer.phone')}
                error={errors.customer?.phone}
              />
            </div>
          </Panel>

          <Panel title={m.shippingSection}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id={fieldId('line1')}
                label={m.address1}
                autoComplete="address-line1"
                registration={register('address.line1')}
                error={errors.address?.line1}
                className="sm:col-span-2"
              />
              <Field
                id={fieldId('line2')}
                label={m.address2}
                autoComplete="address-line2"
                registration={register('address.line2')}
                error={errors.address?.line2}
                className="sm:col-span-2"
              />
              <Field
                id={fieldId('city')}
                label={m.city}
                autoComplete="address-level2"
                registration={register('address.city')}
                error={errors.address?.city}
              />
              <Field
                id={fieldId('region')}
                label={m.region}
                autoComplete="address-level1"
                registration={register('address.region')}
                error={errors.address?.region}
              />
              <Field
                id={fieldId('postal')}
                label={m.postalCode}
                autoComplete="postal-code"
                registration={register('address.postalCode')}
                error={errors.address?.postalCode}
              />
              <Field
                id={fieldId('country')}
                label={m.country}
                autoComplete="country-name"
                registration={register('address.country')}
                error={errors.address?.country}
              />
            </div>
          </Panel>

          <Panel title={m.shippingMethod}>
            {methods.length === 0 ? (
              <p className="text-sm text-(--sf-muted)">{m.noShipping}</p>
            ) : (
              <fieldset className="space-y-3">
                <legend className="sr-only">{m.shippingMethod}</legend>
                {methods.map((method) => (
                  <label
                    key={method.id}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-(--sf-radius) border p-4 transition-colors',
                      shippingMethodId === method.id
                        ? 'border-(--sf-primary) bg-(--sf-primary-soft)'
                        : 'border-(--sf-border) hover:border-(--sf-primary)',
                    )}
                  >
                    <input
                      type="radio"
                      value={method.id}
                      {...register('shippingMethodId')}
                      className="mt-0.5 size-4 accent-(--sf-primary)"
                    />
                    <span className="flex-1">
                      <span className="block text-sm font-medium">{method.name}</span>
                      {method.minDays !== null && method.maxDays !== null && (
                        <span className="block text-sm text-(--sf-muted)">
                          {interpolate(m.deliveryEstimate, {
                            min: method.minDays,
                            max: method.maxDays,
                          })}
                        </span>
                      )}
                      {method.description && (
                        <span className="block text-sm text-(--sf-muted)">
                          {method.description}
                        </span>
                      )}
                    </span>
                    <span className="text-sm font-semibold">
                      {method.price === 0 ? m.free : money(method.price)}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </Panel>

          <Panel title={m.paymentSection}>
            {payments.length === 0 ? (
              <p className="text-sm text-(--sf-muted)">{m.noPayment}</p>
            ) : (
              <label className="flex cursor-pointer items-start gap-3 rounded-(--sf-radius) border border-(--sf-primary) bg-(--sf-primary-soft) p-4">
                <input
                  type="radio"
                  value="CASH_ON_DELIVERY"
                  {...register('paymentMethod')}
                  className="mt-0.5 size-4 accent-(--sf-primary)"
                />
                <Banknote className="size-5 shrink-0 text-(--sf-primary)" aria-hidden />
                <span>
                  <span className="block text-sm font-medium">{m.cashOnDelivery}</span>
                  <span className="block text-sm text-(--sf-muted)">{m.cashOnDeliveryHint}</span>
                </span>
              </label>
            )}
          </Panel>
        </div>

        <aside className={cn(sfCard, 'h-fit p-5 sm:p-6 lg:sticky lg:top-24')}>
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
            disabled={isSubmitting || unavailable || loading || !quote?.ready}
            className={sfButton({ size: 'lg' }, 'mt-6 w-full')}
          >
            {isSubmitting ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <Lock className="size-4" aria-hidden />
            )}
            {isSubmitting ? m.processing : m.placeOrder}
          </button>
        </aside>
      </form>
    </div>
  );
}
