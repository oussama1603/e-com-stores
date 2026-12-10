'use client';

import type { CartQuote, WilayaDeliveryInput } from '@multistore/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { storefrontClient } from '@/lib/storefront-client';
import { cartLineKey, useCart } from './CartProvider';
import { useStorefront } from './StorefrontProvider';

/**
 * Prices the browser cart with the API whenever it changes. Quantities the
 * store can no longer supply are lowered in the cart, and `adjusted` is set so
 * the page can tell the shopper.
 */
export function useCartQuote({
  shippingMethodId,
  delivery,
}: { shippingMethodId?: string; delivery?: WilayaDeliveryInput | null } = {}) {
  const { store } = useStorefront();
  const { lines, ready: cartReady, setQuantity } = useCart();
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [adjusted, setAdjusted] = useState(false);
  const request = useRef(0);

  const key = lines.map((l) => `${cartLineKey(l)}:${l.quantity}`).join('|');
  const deliveryKey = delivery ? `${delivery.wilaya}:${delivery.type}` : '';

  const refresh = useCallback(async () => {
    if (!cartReady) return;
    const id = ++request.current;
    if (lines.length === 0) {
      setQuote(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const result = await storefrontClient.quote(store.slug, {
        items: lines.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
        })),
        shippingMethodId,
        delivery: delivery ?? undefined,
      });
      if (id !== request.current) return;
      setQuote(result);
      for (const line of result.lines) {
        if (line.status === 'insufficient_stock' && line.quantity > 0) {
          setQuantity(cartLineKey(line), line.quantity);
          setAdjusted(true);
        }
      }
    } catch {
      if (id === request.current) setError(true);
    } finally {
      if (id === request.current) setLoading(false);
    }
    // `key` and `deliveryKey` stand for `lines` and `delivery`, whose identity changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartReady, key, shippingMethodId, deliveryKey, store.slug, setQuantity]);

  useEffect(() => {
    const timer = setTimeout(refresh, 150);
    return () => clearTimeout(timer);
  }, [refresh]);

  return { quote, loading: loading || !cartReady, error, adjusted, refresh };
}
