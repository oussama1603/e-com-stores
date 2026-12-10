'use client';

import type { StorefrontProduct } from '@multistore/shared';
import { Check, ShoppingBag, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { useCart } from './CartProvider';
import { QuantityInput } from './QuantityInput';
import { productsPixelParams, trackPixel } from '@/lib/meta-pixel';
import { QuickOrderForm } from './QuickOrderForm';
import { useStorefront } from './StorefrontProvider';
import { sfButton } from './ui';

/**
 * The buy buttons of a product page: "Order now" and "Add to cart". In DZD
 * stores "Order now" opens the wilaya order form; elsewhere it adds the
 * product to the cart and goes straight to checkout.
 */
export function AddToCart({ product }: { product: StorefrontProduct }) {
  const { store, messages, href, money } = useStorefront();
  const { add, lines } = useCart();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const wilayaStore = store.wilayaRates !== null;
  // On phones a buy bar slides up once the main buttons have scrolled out of view.
  const buttonsRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const el = buttonsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setShowBar(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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

  const addToCart = (amount: number) => {
    trackPixel(
      'AddToCart',
      productsPixelParams(
        [{ productId: product.id, quantity: amount, unitPrice: product.price }],
        product.price * amount,
        store.currency,
      ),
    );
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
  };

  const orderNow = () => {
    if (wilayaStore) {
      if (!quickOpen) {
        trackPixel(
          'InitiateCheckout',
          productsPixelParams(
            [{ productId: product.id, quantity: value, unitPrice: product.price }],
            product.price * value,
            store.currency,
          ),
        );
      }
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
      <div ref={buttonsRef} className="grid gap-3 sm:grid-cols-2">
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
            <Check className="pop-in size-5 text-emerald-600" aria-hidden />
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

      <div
        aria-hidden={!showBar || quickOpen}
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 border-t border-(--sf-border) bg-(--sf-surface)/95 px-4 py-3 shadow-[0_-12px_30px_-18px_rgb(15_23_42/0.35)] backdrop-blur transition-transform duration-300 ease-out md:hidden',
          showBar && !quickOpen ? 'translate-y-0' : 'pointer-events-none translate-y-full',
        )}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{product.name}</p>
            <p className="text-sm font-bold text-(--sf-primary)">{money(product.price)}</p>
          </div>
          <button
            type="button"
            tabIndex={showBar ? 0 : -1}
            onClick={orderNow}
            className={sfButton({ size: 'md' }, 'shrink-0')}
          >
            <Zap className="size-4" aria-hidden />
            {messages.product.orderNow}
          </button>
        </div>
      </div>
    </div>
  );
}
