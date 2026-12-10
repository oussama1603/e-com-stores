'use client';

import { interpolate, type StorefrontProduct, type StorefrontVariant } from '@multistore/shared';
import { Check, ShoppingBag, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { cartLineKey, useCart } from './CartProvider';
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
  // A product with choices is bought as one of them. A single choice is picked for the shopper.
  const choices = product.variants;
  const [variantId, setVariantId] = useState<string | null>(
    choices.length === 1 ? (choices[0]?.id ?? null) : null,
  );
  const [askChoice, setAskChoice] = useState(false);
  const variant = choices.find((v) => v.id === variantId) ?? null;
  const needsChoice = choices.length > 0 && variant === null;
  const unitPrice = variant?.price ?? product.price;
  const available = variant ? variant.maxQuantity : product.maxQuantity;
  const variantLabel =
    variant && product.optionName ? `${product.optionName}: ${variant.label}` : null;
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

  const lineKey = cartLineKey({ productId: product.id, variantId: variant?.id ?? null });
  const inCart = lines.find((l) => cartLineKey(l) === lineKey)?.quantity ?? 0;
  const remaining = Math.max(0, available - inCart);
  // "Order now" in a DZD store does not use the cart, so the full stock is available.
  const max = Math.max(wilayaStore ? available : remaining, 1);
  const value = Math.min(quantity, max);

  /** Points the shopper at the choices when none is picked yet. */
  const choiceMissing = () => {
    if (!needsChoice) return false;
    setAskChoice(true);
    document
      .getElementById('product-choices')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  };

  const addToCart = (amount: number) => {
    trackPixel(
      'AddToCart',
      productsPixelParams(
        [{ productId: product.id, quantity: amount, unitPrice }],
        unitPrice * amount,
        store.currency,
      ),
    );
    add(
      {
        productId: product.id,
        variantId: variant?.id ?? null,
        variantLabel,
        name: product.name,
        slug: product.slug,
        imageUrl: product.images[0]?.url ?? null,
      },
      amount,
      available,
    );
  };

  const orderNow = () => {
    if (choiceMissing()) return;
    if (wilayaStore) {
      if (!quickOpen) {
        trackPixel(
          'InitiateCheckout',
          productsPixelParams(
            [{ productId: product.id, quantity: value, unitPrice }],
            unitPrice * value,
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
      {choices.length > 0 && (
        <ChoicePicker
          name={product.optionName ?? ''}
          choices={choices}
          selected={variantId}
          showPrices={choices.some((v) => v.price !== choices[0]?.price)}
          invalid={askChoice && needsChoice}
          onSelect={(id) => {
            setVariantId(id);
            setAskChoice(false);
            setQuantity(1);
            setQuickOpen(false);
          }}
        />
      )}
      <QuantityInput value={value} max={max} onChange={setQuantity} />
      <div ref={buttonsRef} className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={orderNow} className={sfButton({ size: 'lg' })}>
          <Zap className="size-5" aria-hidden />
          {messages.product.orderNow}
        </button>
        <button
          type="button"
          disabled={!needsChoice && remaining === 0}
          onClick={() => {
            if (choiceMissing()) return;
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
      {wilayaStore && quickOpen && (
        <QuickOrderForm
          product={product}
          quantity={value}
          variant={variant ? { id: variant.id, label: variantLabel, price: unitPrice } : null}
        />
      )}

      <div
        aria-hidden={!showBar || quickOpen}
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 border-t border-(--sf-border) bg-(--sf-surface)/95 px-4 py-3 shadow-[0_-12px_30px_-18px_rgb(15_23_42/0.35)] backdrop-blur transition-transform duration-300 ease-out md:hidden',
          showBar && !quickOpen ? 'translate-y-0' : 'pointer-events-none translate-y-full',
        )}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {product.name}
              {variant && <span className="text-(--sf-muted)"> · {variant.label}</span>}
            </p>
            <p className="text-sm font-bold text-(--sf-primary)">{money(unitPrice)}</p>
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

/**
 * The product's choices as buttons (M, L, XL... or 10 ml, Bottle). Sold-out
 * choices are crossed out; when the choices cost different amounts, each
 * shows its price.
 */
function ChoicePicker({
  name,
  choices,
  selected,
  showPrices,
  invalid,
  onSelect,
}: {
  name: string;
  choices: StorefrontVariant[];
  selected: string | null;
  showPrices: boolean;
  invalid: boolean;
  onSelect: (id: string) => void;
}) {
  const { messages, money } = useStorefront();
  const picked = choices.find((v) => v.id === selected);
  return (
    <fieldset id="product-choices" className="scroll-mt-28">
      <legend className="mb-2 text-sm font-medium">
        {name}
        {picked && <span className="font-normal text-(--sf-muted)">: {picked.label}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => {
          const active = choice.id === selected;
          return (
            <button
              key={choice.id}
              type="button"
              aria-pressed={active}
              disabled={!choice.inStock}
              onClick={() => onSelect(choice.id)}
              className={cn(
                'flex min-w-12 cursor-pointer flex-col items-center justify-center rounded-(--sf-button-radius) border px-4 py-2 text-sm font-medium transition-colors duration-150',
                active
                  ? 'border-(--sf-primary) bg-(--sf-primary) text-(--sf-on-primary)'
                  : 'border-(--sf-border) bg-(--sf-surface) text-(--sf-text) hover:border-(--sf-primary)',
                !choice.inStock &&
                  'cursor-not-allowed text-(--sf-muted) line-through opacity-50 hover:border-(--sf-border)',
                invalid && !active && 'border-red-400',
              )}
            >
              <span dir="auto">{choice.label}</span>
              {showPrices && (
                <span
                  className={cn('text-xs font-normal', active ? 'opacity-90' : 'text-(--sf-muted)')}
                >
                  {money(choice.price)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {invalid && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {interpolate(messages.product.chooseOption, { option: name })}
        </p>
      )}
    </fieldset>
  );
}
