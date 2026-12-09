'use client';

import { Banknote, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { storefrontClient } from '@/lib/storefront-client';
import { useCart } from './CartProvider';
import {
  CheckoutLayout,
  CheckoutPanel,
  CheckoutSummary,
  initialAddress,
  SavedAddressPicker,
  type CheckoutAccount,
} from './CheckoutParts';
import { useStorefront } from './StorefrontProvider';
import { useCartQuote } from './use-cart-quote';
import { container } from './ui';
import {
  WilayaFields,
  useWilayaDelivery,
  useWilayaForm,
  wilayaCustomer,
  type WilayaFormValues,
  type WilayaPrefill,
} from './WilayaFields';

/** Cart checkout for DZD stores: delivery per wilaya, at home or at the office. */
export function WilayaCheckoutForm({ account }: { account: CheckoutAccount }) {
  const { store, messages, href } = useStorefront();
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const m = messages.checkout;
  // Signed-in customers start with their default address, or at least their name and phone.
  const initial = initialAddress(account);
  const prefill: WilayaPrefill | null = initial
    ? initial
    : account
      ? { fullName: account.customer.name, phone: account.customer.phone ?? '', wilaya: null }
      : null;
  const form = useWilayaForm(prefill ?? undefined);
  const [addressId, setAddressId] = useState(initial?.id ?? 'new');
  const [saveAddress, setSaveAddress] = useState(true);

  const pickAddress = (id: string) => {
    setAddressId(id);
    const address = account?.addresses.find((a) => a.id === id);
    if (!address) return;
    const customer = wilayaCustomer(address);
    form.setValue('customer.firstName', customer.firstName);
    form.setValue('customer.lastName', customer.lastName);
    form.setValue('customer.phone', customer.phone);
    form.setValue('delivery.wilaya', address.wilaya ? String(address.wilaya) : '');
  };
  const { code, type, price } = useWilayaDelivery(form);
  const {
    quote,
    loading,
    error: quoteError,
    refresh,
  } = useCartQuote({
    delivery: code && price !== null ? { wilaya: code, type } : null,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);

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

  const onSubmit = async (values: WilayaFormValues) => {
    setFormError(null);
    try {
      const order = await storefrontClient.placeOrder(store.slug, {
        mode: 'wilaya',
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        paymentMethod: 'CASH_ON_DELIVERY',
        saveAddress: Boolean(account) && addressId === 'new' && saveAddress,
        ...values,
      });
      setPlaced(true);
      clear();
      router.push(href(`/orders/${order.token}`));
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CART_CHANGED') {
        setFormError(m.cartChanged);
        refresh();
      } else {
        setFormError(m.error);
      }
    }
  };

  return (
    <CheckoutLayout
      account={account}
      error={formError}
      onSubmit={form.handleSubmit(onSubmit)}
      summary={
        <CheckoutSummary
          quote={quote}
          quoteError={quoteError}
          refresh={refresh}
          submitting={form.formState.isSubmitting}
          disabled={!store.payments.cashOnDelivery || loading || !quote?.ready}
        />
      }
    >
      <CheckoutPanel index={0} title={m.shippingSection}>
        <SavedAddressPicker
          account={account}
          value={addressId}
          onChange={pickAddress}
          save={saveAddress}
          onSaveChange={setSaveAddress}
        />
        <WilayaFields form={form} idPrefix="checkout" />
      </CheckoutPanel>
      <CheckoutPanel index={1} title={m.paymentSection}>
        {store.payments.cashOnDelivery ? (
          <div className="flex items-start gap-3 rounded-(--sf-radius) border border-(--sf-primary) bg-(--sf-primary-soft) p-4">
            <Banknote className="size-5 shrink-0 text-(--sf-primary)" aria-hidden />
            <span>
              <span className="block text-sm font-medium">{m.cashOnDelivery}</span>
              <span className="block text-sm text-(--sf-muted)">{m.cashOnDeliveryHint}</span>
            </span>
          </div>
        ) : (
          <p className="text-sm text-(--sf-muted)">{m.noPayment}</p>
        )}
      </CheckoutPanel>
    </CheckoutLayout>
  );
}
