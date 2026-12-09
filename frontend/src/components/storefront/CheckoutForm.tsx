'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  createStandardCheckoutSchema,
  interpolate,
  type CustomerAddress,
} from '@multistore/shared';
import { Banknote, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm, type FieldError, type UseFormRegisterReturn } from 'react-hook-form';
import type { z } from 'zod';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { storefrontClient } from '@/lib/storefront-client';
import { useCart } from './CartProvider';
import { useStorefront } from './StorefrontProvider';
import {
  CheckoutLayout,
  CheckoutPanel,
  CheckoutSummary,
  initialAddress,
  SavedAddressPicker,
  type CheckoutAccount,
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

function addressFields(address: CustomerAddress | null) {
  return {
    line1: address?.line1 ?? '',
    line2: address?.line2 ?? '',
    city: address?.city ?? '',
    region: address?.region ?? '',
    postalCode: address?.postalCode ?? '',
    country: address?.country ?? '',
  };
}

export function CheckoutForm({ account }: { account: CheckoutAccount }) {
  const { store, messages, href, money } = useStorefront();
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
  const payments = store.payments.cashOnDelivery ? (['CASH_ON_DELIVERY'] as const) : [];

  // Signed-in customers start with their default address and their own details.
  const initial = initialAddress(account);
  const [addressId, setAddressId] = useState(initial?.id ?? 'new');
  const [saveAddress, setSaveAddress] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      shippingMethodId: methods[0]?.id ?? '',
      paymentMethod: 'CASH_ON_DELIVERY',
      customer: {
        name: initial?.fullName || account?.customer.name || '',
        email: account?.customer.email ?? '',
        phone: initial?.phone || account?.customer.phone || '',
      },
      address: addressFields(initial),
    },
  });

  const pickAddress = (id: string) => {
    setAddressId(id);
    const address = account?.addresses.find((a) => a.id === id) ?? null;
    for (const [key, value] of Object.entries(addressFields(address))) {
      setValue(`address.${key as keyof ReturnType<typeof addressFields>}`, value, {
        shouldValidate: false,
      });
    }
    if (address?.fullName) setValue('customer.name', address.fullName);
    if (address?.phone) setValue('customer.phone', address.phone);
  };

  const shippingMethodId = watch('shippingMethodId');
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
        saveAddress: Boolean(account) && addressId === 'new' && saveAddress,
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
    <CheckoutLayout
      account={account}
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
      <CheckoutPanel index={0} title={m.contactSection}>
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
      </CheckoutPanel>

      <CheckoutPanel index={1} title={m.shippingSection}>
        <SavedAddressPicker
          account={account}
          value={addressId}
          onChange={pickAddress}
          save={saveAddress}
          onSaveChange={setSaveAddress}
        />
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
      </CheckoutPanel>

      <CheckoutPanel index={2} title={m.shippingMethod}>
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

      <CheckoutPanel index={3} title={m.paymentSection}>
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
      </CheckoutPanel>
    </CheckoutLayout>
  );
}
