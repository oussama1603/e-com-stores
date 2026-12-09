'use client';

import type { StorefrontPaymentMethod } from '@multistore/shared';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { storefrontClient } from '@/lib/storefront-client';
import { useCart } from './CartProvider';
import {
  availablePayments,
  CheckoutLayout,
  CheckoutPanel,
  CheckoutSummary,
  goToOrder,
  orderErrorMessage,
  PaymentOptions,
  returnVia,
} from './CheckoutParts';
import { useStorefront } from './StorefrontProvider';
import { useCartQuote } from './use-cart-quote';
import { container } from './ui';
import {
  WilayaFields,
  useWilayaDelivery,
  useWilayaForm,
  type WilayaFormValues,
} from './WilayaFields';

/** Cart checkout for DZD stores: delivery per wilaya, at home or at the office. */
export function WilayaCheckoutForm() {
  const { store, messages, href, basePath } = useStorefront();
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const m = messages.checkout;
  const form = useWilayaForm();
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
  const payments = availablePayments(store);
  const [paymentMethod, setPaymentMethod] = useState<StorefrontPaymentMethod>(
    payments[0] ?? 'CASH_ON_DELIVERY',
  );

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
        paymentMethod,
        returnVia: returnVia(basePath),
        ...values,
      });
      setPlaced(true);
      clear();
      goToOrder(order, href, router.push);
    } catch (error) {
      setFormError(orderErrorMessage(error, m));
      refresh();
    }
  };

  return (
    <CheckoutLayout
      error={formError}
      onSubmit={form.handleSubmit(onSubmit)}
      summary={
        <CheckoutSummary
          quote={quote}
          quoteError={quoteError}
          refresh={refresh}
          submitting={form.formState.isSubmitting}
          disabled={payments.length === 0 || loading || !quote?.ready}
        />
      }
    >
      <CheckoutPanel index={0} title={m.shippingSection}>
        <WilayaFields form={form} idPrefix="checkout" />
      </CheckoutPanel>
      <CheckoutPanel index={1} title={m.paymentSection}>
        <PaymentOptions value={paymentMethod} onChange={setPaymentMethod} />
      </CheckoutPanel>
    </CheckoutLayout>
  );
}
