'use client';

import type { StorefrontProduct } from '@multistore/shared';
import { Loader2, TriangleAlert, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { storefrontClient } from '@/lib/storefront-client';
import { goToOrder, orderErrorMessage } from './CheckoutParts';
import { useStorefront } from './StorefrontProvider';
import { headingFont, sfButton, sfCard } from './ui';
import {
  WilayaFields,
  useWilayaDelivery,
  useWilayaForm,
  type WilayaFormValues,
} from './WilayaFields';

/**
 * "Order now" for DZD stores: one product, ordered straight from its page
 * with a name, a phone number and a wilaya. Payment is cash on delivery,
 * or card when the store only takes cards.
 */
export function QuickOrderForm({
  product,
  quantity,
  variant,
}: {
  product: StorefrontProduct;
  quantity: number;
  /** The chosen size or volume, for a product that has choices. */
  variant: { id: string; label: string | null; price: number } | null;
}) {
  const { store, messages, href, money, address } = useStorefront();
  const router = useRouter();
  const form = useWilayaForm();
  const { price } = useWilayaDelivery(form);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const busy = form.formState.isSubmitting || placed;

  const subtotal = (variant?.price ?? product.price) * quantity;

  const onSubmit = async (values: WilayaFormValues) => {
    setError(null);
    try {
      const order = await storefrontClient.placeOrder(store.slug, {
        mode: 'wilaya',
        items: [{ productId: product.id, variantId: variant?.id ?? null, quantity }],
        paymentMethod: store.payments.cashOnDelivery ? 'CASH_ON_DELIVERY' : 'CARD',
        returnVia: address,
        ...values,
      });
      setPlaced(true);
      goToOrder(order, href, router.push);
    } catch (err) {
      setError(orderErrorMessage(err, messages.checkout));
      router.refresh();
    }
  };

  return (
    <form
      id="quick-order"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className={cn(sfCard, 'enter-up scroll-mt-24 p-5 sm:p-6')}
    >
      <h2 className={cn(headingFont, 'mb-5 flex items-center gap-2 text-lg font-semibold')}>
        <Zap className="size-5 text-(--sf-primary)" aria-hidden />
        {messages.product.orderNowTitle}
      </h2>

      {error && (
        <p
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-(--sf-radius) border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <WilayaFields form={form} idPrefix="quick" />

      <dl className="mt-6 space-y-2 border-t border-(--sf-border) pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-(--sf-muted)">
            {product.name}
            {variant?.label && <> ({variant.label})</>} <span dir="ltr">x {quantity}</span>
          </dt>
          <dd className="font-medium">{money(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-(--sf-muted)">{messages.checkout.deliveryType}</dt>
          <dd className="font-medium">
            {price === null ? '-' : price === 0 ? messages.checkout.free : money(price)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 pt-1 text-base font-semibold">
          <dt>{messages.cart.total}</dt>
          <dd>{money(subtotal + (price ?? 0))}</dd>
        </div>
      </dl>

      <button type="submit" disabled={busy} className={sfButton({ size: 'lg' }, 'mt-5 w-full')}>
        {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {busy ? messages.checkout.processing : messages.product.confirmOrder}
      </button>
      <p className="mt-3 text-center text-xs text-(--sf-muted)">
        {messages.checkout.cashOnDelivery}: {messages.checkout.cashOnDeliveryHint}
      </p>
    </form>
  );
}
