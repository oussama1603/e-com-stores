'use client';

import type { CartQuote } from '@multistore/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { storefrontClient } from '@/lib/storefront-client';
import { useCart } from './CartProvider';
import { useStorefront } from './StorefrontProvider';

/**
 * Prices the browser cart with the API whenever it changes. Quantities the
 * store can no longer supply are lowered in the cart, and `adjusted` is set so
 * the page can tell the shopper.
 */
export function useCartQuote(shippingMethodId?: string) {
  const { store } = useStorefront();
  const { lines, ready: cartReady, setQuantity } = useCart();
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [adjusted, setAdjusted] = useState(false);
  const request = useRef(0);

  const key = lines.map((l) => `${l.productId}:${l.quantity}`).join('|');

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
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        shippingMethodId,
      });
      if (id !== request.current) return;
      setQuote(result);
      for (const line of result.lines) {
        if (line.status === 'insufficient_stock' && line.quantity > 0) {
          setQuantity(line.productId, line.quantity);
          setAdjusted(true);
        }
      }
    } catch {
      if (id === request.current) setError(true);
    } finally {
      if (id === request.current) setLoading(false);
    }
    // `key` stands for `lines`; refetching on identity changes alone is not needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartReady, key, shippingMethodId, store.slug, setQuantity]);

  useEffect(() => {
    const timer = setTimeout(refresh, 150);
    return () => clearTimeout(timer);
  }, [refresh]);

  return { quote, loading: loading || !cartReady, error, adjusted, refresh };
}
