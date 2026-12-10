'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createStandardCheckoutSchema, interpolate } from '@multistore/shared';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch, type FieldError, type UseFormRegisterReturn } from 'react-hook-form';
import type { z } from 'zod';
import { cn } from '@/lib/cn';
import { storefrontClient } from '@/lib/storefront-client';
import { productsPixelParams } from '@/lib/meta-pixel';
import { useCart } from './CartProvider';
import { PixelEvent } from './MetaPixel';
import { useStorefront } from './StorefrontProvider';
import {
  availablePayments,
  CheckoutLayout,
  CheckoutPanel,
  CheckoutSummary,
  goToOrder,
  orderErrorMessage,
  PaymentOptions,
} from './CheckoutParts';
import { useCartQuote } from './use-cart-quote';
import { container, sfInput } from './ui';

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

export function CheckoutForm() {
  const { store, messages, href, money, address } = useStorefront();
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const m = messages.checkout;

  const schema = useMemo(
    () => createStandardCheckoutSchema(messages.validation).omit({ items: true, mode: true }),
    [messages.validation],
  );
  type FormInput = z.input<typeof schema>;
  type FormOutput = z.output<typeof schema>;

  const methods = store.shippingMethods;
  const payments = availablePayments(store);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      shippingMethodId: methods[0]?.id ?? '',
      paymentMethod: payments[0] ?? 'CASH_ON_DELIVERY',
      customer: { name: '', phone: '' },
      address: { line1: '', city: '', postalCode: '' },
    },
  });

  const shippingMethodId = useWatch({ control, name: 'shippingMethodId' });
  const paymentMethod = useWatch({ control, name: 'paymentMethod' });
  const {
    quote,
    loading,
    error: quoteError,
    refresh,
  } = useCartQuote({ shippingMethodId: shippingMethodId || undefined });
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
        mode: 'standard',
        ...values,
        returnVia: address,
        items: lines.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
        })),
      });
      setPlaced(true);
      clear();
      goToOrder(order, href, router.push);
    } catch (error) {
      setFormError(orderErrorMessage(error, m));
      void refresh();
    }
  };

  const fieldId = (name: string) => `checkout-${name}`;

  return (
    <>
      {quote ? (
        <PixelEvent
          event="InitiateCheckout"
          params={productsPixelParams(quote.lines, quote.subtotal, store.currency)}
        />
      ) : null}
      <CheckoutLayout
        error={formError}
        onSubmit={handleSubmit(onSubmit)}
        summary={
          <CheckoutSummary
            quote={quote}
            quoteError={quoteError}
            refresh={refresh}
            submitting={isSubmitting}
            disabled={unavailable || loading || !quote?.ready}
          />
        }
      >
        {/* One section: who receives the order and where. Name and phone are how the store contacts them. */}
        <CheckoutPanel index={0} title={m.shippingSection}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id={fieldId('name')}
              label={m.fullName}
              autoComplete="name"
              registration={register('customer.name')}
              error={errors.customer?.name}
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
            <Field
              id={fieldId('line1')}
              label={m.address1}
              autoComplete="address-line1"
              registration={register('address.line1')}
              error={errors.address?.line1}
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
              id={fieldId('postal')}
              label={m.postalCode}
              autoComplete="postal-code"
              registration={register('address.postalCode')}
              error={errors.address?.postalCode}
            />
          </div>
        </CheckoutPanel>

        <CheckoutPanel index={1} title={m.shippingMethod}>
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
                      <span className="block text-sm text-(--sf-muted)">{method.description}</span>
                    )}
                  </span>
                  <span className="text-sm font-semibold">
                    {method.price === 0 ? m.free : money(method.price)}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
        </CheckoutPanel>

        <CheckoutPanel index={2} title={m.paymentSection}>
          <PaymentOptions
            value={paymentMethod}
            onChange={(method) => setValue('paymentMethod', method)}
          />
        </CheckoutPanel>
      </CheckoutLayout>
    </>
  );
}
