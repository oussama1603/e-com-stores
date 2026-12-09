'use client';

import type { StorefrontProduct } from '@multistore/shared';
import { Check, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from './CartProvider';
import { QuantityInput } from './QuantityInput';
import { useStorefront } from './StorefrontProvider';
import { sfButton } from './ui';

export function AddToCart({ product }: { product: StorefrontProduct }) {
  const { messages, href } = useStorefront();
  const { add, lines } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2500);
    return () => clearTimeout(timer);
  }, [added]);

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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <QuantityInput
          value={Math.min(quantity, Math.max(remaining, 1))}
          max={Math.max(remaining, 1)}
          onChange={setQuantity}
        />
        <button
          type="button"
          disabled={remaining === 0}
          onClick={() => {
            add(
              {
                productId: product.id,
                name: product.name,
                slug: product.slug,
                imageUrl: product.images[0]?.url ?? null,
              },
              Math.min(quantity, remaining),
              product.maxQuantity,
            );
            setQuantity(1);
            setAdded(true);
          }}
          className={sfButton({ size: 'lg' }, 'flex-1')}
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
          <Link href={href('/checkout')} className="font-medium text-(--sf-primary) underline">
            {messages.cart.checkout}
          </Link>
        )}
      </p>
    </div>
  );
}
