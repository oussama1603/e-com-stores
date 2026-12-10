'use client';

import { interpolate, variantLabel, type StorefrontProduct } from '@multistore/shared';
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
  // A product with choices is bought as one of them: a value of its option,
  // or of both options (a size and a color). A lone value is picked for the shopper.
  const choices = product.variants;
  const values1 = uniqueValues(choices.map((v) => v.label));
  const values2 = uniqueValues(choices.map((v) => v.label2));
  const twoOptions = values2.length > 0;
  const [pick1, setPick1] = useState<string | null>(values1.length === 1 ? values1[0]! : null);
  const [pick2, setPick2] = useState<string | null>(values2.length === 1 ? values2[0]! : null);
  const [askChoice, setAskChoice] = useState(false);
  const variant =
    choices.find((v) => v.label === pick1 && (!twoOptions || v.label2 === pick2)) ?? null;
  const needsChoice = choices.length > 0 && variant === null;
  const unitPrice = variant?.price ?? product.price;
  const available = variant ? variant.maxQuantity : product.maxQuantity;
  const chosenLabel = variant ? variantLabel(product, variant) : null;
  const inStockWith = (label: string | null, label2: string | null) =>
    choices.some(
      (v) =>
        v.inStock &&
        (label === null || v.label === label) &&
        (label2 === null || v.label2 === label2),
    );
  const choose = (option: 1 | 2, value: string) => {
    if (option === 1) {
      setPick1(value);
      // A color that is sold out in the new size is let go.
      if (pick2 && !inStockWith(value, pick2)) setPick2(null);
    } else {
      setPick2(value);
      if (pick1 && !inStockWith(pick1, value)) setPick1(null);
    }
    setAskChoice(false);
    setQuantity(1);
    setQuickOpen(false);
  };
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
        variantLabel: chosenLabel,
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
        <div id="product-choices" className="scroll-mt-28 space-y-4">
          <OptionPicker
            name={product.optionName ?? ''}
            values={values1}
            selected={pick1}
            swatches={product.swatches}
            isAvailable={(value) => inStockWith(value, twoOptions ? pick2 : null)}
            // Each value's price is shown only for a single option whose prices differ.
            priceOf={
              !twoOptions && choices.some((v) => v.price !== choices[0]?.price)
                ? (value) => choices.find((v) => v.label === value)?.price ?? null
                : null
            }
            invalid={askChoice && pick1 === null}
            onSelect={(value) => choose(1, value)}
          />
          {twoOptions && (
            <OptionPicker
              name={product.option2Name ?? ''}
              values={values2}
              selected={pick2}
              swatches={product.swatches}
              isAvailable={(value) => inStockWith(pick1, value)}
              priceOf={null}
              invalid={askChoice && pick1 !== null && pick2 === null}
              onSelect={(value) => choose(2, value)}
            />
          )}
        </div>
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
          variant={variant ? { id: variant.id, label: chosenLabel, price: unitPrice } : null}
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
              {variant && (
                <span className="text-(--sf-muted)">
                  {' '}
                  · {variant.label2 ? `${variant.label} / ${variant.label2}` : variant.label}
                </span>
              )}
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

/** The values in order, without repeats or empty ones. */
function uniqueValues(values: (string | null)[]): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

/**
 * One option's values as buttons (M, L, XL... or 10 ml, Bottle), or as round
 * color dots when the owner gave them colors. Values sold out with the other
 * pick are crossed out.
 */
function OptionPicker({
  name,
  values,
  selected,
  swatches,
  isAvailable,
  priceOf,
  invalid,
  onSelect,
}: {
  name: string;
  values: string[];
  selected: string | null;
  swatches: Record<string, string>;
  isAvailable: (value: string) => boolean;
  priceOf: ((value: string) => number | null) | null;
  invalid: boolean;
  onSelect: (value: string) => void;
}) {
  const { messages, money } = useStorefront();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">
        {name}
        {selected && <span className="font-normal text-(--sf-muted)">: {selected}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {values.map((value) => {
          const active = value === selected;
          const available = isAvailable(value);
          const swatch = swatches[value];
          if (swatch) {
            return (
              <button
                key={value}
                type="button"
                title={value}
                aria-label={value}
                aria-pressed={active}
                disabled={!available}
                onClick={() => onSelect(value)}
                className={cn(
                  'relative size-10 cursor-pointer rounded-full border-0 p-0 ring-offset-2 ring-offset-(--sf-surface) transition-shadow duration-150',
                  active
                    ? 'ring-2 ring-(--sf-primary)'
                    : 'ring-1 ring-(--sf-border) hover:ring-2 hover:ring-[color-mix(in_srgb,var(--sf-primary)_50%,transparent)]',
                  !available &&
                    'cursor-not-allowed opacity-40 hover:ring-1 hover:ring-(--sf-border)',
                  invalid && !active && 'ring-red-400',
                )}
              >
                <span
                  aria-hidden
                  className="absolute inset-0.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
                  style={{ backgroundColor: swatch }}
                />
                {!available && (
                  <span
                    aria-hidden
                    className="absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 -rotate-45 rounded bg-(--sf-text)"
                  />
                )}
              </button>
            );
          }
          const price = priceOf?.(value) ?? null;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              disabled={!available}
              onClick={() => onSelect(value)}
              className={cn(
                'flex min-w-12 cursor-pointer flex-col items-center justify-center rounded-(--sf-button-radius) border px-4 py-2 text-sm font-medium transition-colors duration-150',
                active
                  ? 'border-(--sf-primary) bg-(--sf-primary) text-(--sf-on-primary)'
                  : 'border-(--sf-border) bg-(--sf-surface) text-(--sf-text) hover:border-(--sf-primary)',
                !available &&
                  'cursor-not-allowed text-(--sf-muted) line-through opacity-50 hover:border-(--sf-border)',
                invalid && !active && 'border-red-400',
              )}
            >
              <span dir="auto">{value}</span>
              {price !== null && (
                <span
                  className={cn('text-xs font-normal', active ? 'opacity-90' : 'text-(--sf-muted)')}
                >
                  {money(price)}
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
