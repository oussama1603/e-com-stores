'use client';

import type { StorefrontProduct } from '@multistore/shared';
import { Check, ShoppingBag, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from './CartProvider';
import { QuantityInput } from './QuantityInput';
import { QuickOrderForm } from './QuickOrderForm';
import { useStorefront } from './StorefrontProvider';
import { sfButton } from './ui';

/**
 * The buy buttons of a product page: "Order now" and "Add to cart". In DZD
 * stores "Order now" opens the wilaya order form; elsewhere it adds the
 * product to the cart and goes straight to checkout.
 */
export function AddToCart({ product }: { product: StorefrontProduct }) {
  const { store, messages, href } = useStorefront();
  const { add, lines } = useCart();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const wilayaStore = store.wilayaRates !== null;

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2500);
    return () => clearTimeout(timer);
  }, [added]);

  useEffect(() => {
    if (quickOpen) {
      document
        .getElementById('quick-order')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [quickOpen]);

  if (!product.inStock) {
    return (
      <button
        type="button"
        disabled
        className={sfButton({ variant: 'outline', size: 'lg' }, 'w-full')}
      >
        {messages.product.outOfStock}
      </button>
    );
  }

  const inCart = lines.find((l) => l.productId === product.id)?.quantity ?? 0;
  const remaining = Math.max(0, product.maxQuantity - inCart);
  // "Order now" in a DZD store does not use the cart, so the full stock is available.
  const max = wilayaStore ? product.maxQuantity : Math.max(remaining, 1);
  const value = Math.min(quantity, max);

  const addToCart = (amount: number) =>
    add(
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        imageUrl: product.images[0]?.url ?? null,
      },
      amount,
      product.maxQuantity,
    );

  const orderNow = () => {
    if (wilayaStore) {
      setQuickOpen(true);
      document
        .getElementById('quick-order')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (remaining > 0) addToCart(Math.min(value, remaining));
    router.push(href('/checkout'));
  };

  return (
    <div className="space-y-3">
      <QuantityInput value={value} max={max} onChange={setQuantity} />
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={orderNow} className={sfButton({ size: 'lg' })}>
          <Zap className="size-5" aria-hidden />
          {messages.product.orderNow}
        </button>
        <button
          type="button"
          disabled={remaining === 0}
          onClick={() => {
            addToCart(Math.min(value, remaining));
            setQuantity(1);
            setAdded(true);
          }}
          className={sfButton({ variant: 'outline', size: 'lg' })}
        >
          {added ? (
            <Check className="size-5" aria-hidden />
          ) : (
            <ShoppingBag className="size-5" aria-hidden />
          )}
          {added ? messages.product.addedToCart : messages.product.addToCart}
        </button>
      </div>
      <p role="status" className="min-h-5 text-sm">
        {added && (
          <Link href={href('/cart')} className="font-medium text-(--sf-primary) underline">
            {messages.common.cart}
          </Link>
        )}
      </p>
      {wilayaStore && quickOpen && <QuickOrderForm product={product} quantity={value} />}
    </div>
  );
}
