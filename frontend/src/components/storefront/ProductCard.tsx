import type { Messages, StoreTheme, StorefrontProduct } from '@multistore/shared';
import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { Children } from 'react';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { headingFont } from './ui';

const ASPECT: Record<StoreTheme['productCard']['imageAspect'], string> = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
};

const CARD: Record<StoreTheme['productCard']['style'], string> = {
  minimal: '',
  bordered:
    'border border-(--sf-border) bg-(--sf-surface) hover:border-[color-mix(in_srgb,var(--sf-primary)_40%,var(--sf-border))] hover:shadow-[0_18px_40px_-20px_rgb(15_23_42/0.25)]',
  elevated:
    'bg-(--sf-surface) shadow-[0_1px_3px_rgb(15_23_42/0.08)] hover:shadow-[0_22px_44px_-18px_rgb(15_23_42/0.28)]',
};

export function ProductImage({
  url,
  alt,
  className,
  style,
}: {
  url: string | undefined | null;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!url) {
    // No photo yet: a soft gradient with the product's initial, in the theme colors.
    const initial = alt.trim().charAt(0).toUpperCase();
    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={cn(
          'relative flex items-center justify-center overflow-hidden text-(--sf-primary)',
          'bg-[radial-gradient(circle_at_30%_20%,var(--sf-surface),var(--sf-primary-soft)_60%)]',
          className,
        )}
      >
        <span
          aria-hidden
          className="absolute -end-6 -bottom-6 size-24 rounded-full bg-(--sf-primary) opacity-10"
        />
        <span
          aria-hidden
          className="absolute -start-4 -top-4 size-16 rounded-full bg-(--sf-primary) opacity-[0.07]"
        />
        {initial ? (
          <span
            aria-hidden
            className={cn(headingFont, 'text-5xl font-bold opacity-70 select-none sm:text-6xl')}
          >
            {initial}
          </span>
        ) : (
          <ShoppingBag className="size-10 opacity-60" aria-hidden />
        )}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      style={style}
      className={cn('object-cover', className)}
    />
  );
}

/** A pack without its own picture: its products' pictures side by side. */
export function PackCollage({
  urls,
  name,
  className,
}: {
  urls: string[];
  name: string;
  className?: string;
}) {
  const shown = urls.slice(0, 4);
  return (
    <div
      role="img"
      aria-label={name}
      className={cn(
        'grid size-full gap-0.5 bg-(--sf-border)',
        shown.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
        shown.length === 3 && 'grid-rows-2 [&>*:first-child]:row-span-2',
        className,
      )}
    >
      {shown.map((url, i) => (
        <img key={i} src={url} alt="" loading="lazy" className="size-full object-cover" />
      ))}
    </div>
  );
}

export function ProductCard({
  product,
  theme,
  messages,
  href,
  price,
  regularPrice = null,
}: {
  product: StorefrontProduct;
  theme: StoreTheme;
  messages: Messages;
  href: string;
  price: string;
  /** A pack's price bought one by one, crossed out next to the price. */
  regularPrice?: string | null;
}) {
  const { style, imageAspect } = theme.productCard;
  const padded = style !== 'minimal';

  return (
    <Link
      href={href}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-(--sf-radius) text-(--sf-text) no-underline transition-[box-shadow,transform,border-color] duration-300 ease-out hover:-translate-y-1 hover:no-underline',
        CARD[style],
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-(--sf-primary-soft)',
          ASPECT[imageAspect],
          !padded && 'rounded-(--sf-radius)',
        )}
      >
        {!product.images[0] && product.pack && product.pack.items.some((i) => i.imageUrl) ? (
          <PackCollage
            urls={product.pack.items.flatMap((i) => (i.imageUrl ? [i.imageUrl] : []))}
            name={product.name}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <ProductImage
            url={product.images[0]?.url}
            alt={product.name}
            className="size-full transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        )}
        <span
          aria-hidden
          className="absolute end-3 bottom-3 flex size-9 translate-y-2 items-center justify-center rounded-full bg-(--sf-surface) text-(--sf-primary) opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <ArrowUpRight className="size-4 rtl:-scale-x-100" />
        </span>
        {!product.inStock && (
          <span className="absolute start-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white">
            {messages.product.outOfStock}
          </span>
        )}
        {product.pack && (
          <span className="absolute end-3 top-3 rounded-full bg-(--sf-primary) px-2.5 py-1 text-xs font-semibold text-(--sf-on-primary) shadow-sm">
            {messages.product.pack}
          </span>
        )}
      </div>
      <div className={cn('flex flex-1 flex-col gap-1', padded ? 'p-4' : 'pt-3')}>
        {product.category && (
          <span className="text-xs text-(--sf-muted)">{product.category.name}</span>
        )}
        <h3
          className={cn(
            headingFont,
            'line-clamp-2 text-sm font-medium transition-colors group-hover:text-(--sf-primary)',
          )}
        >
          {product.name}
        </h3>
        <span className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="text-base font-semibold text-(--sf-primary)">{price}</span>
          {regularPrice && <s className="text-sm text-(--sf-muted)">{regularPrice}</s>}
        </span>
      </div>
    </Link>
  );
}

const GRID_COLUMNS: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-3 lg:grid-cols-4',
};

export function ProductGrid({
  columns = 4,
  children,
}: {
  columns?: number;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6', GRID_COLUMNS[columns])}>
      {Children.map(children, (child, index) => (
        <div className="enter-up" style={stagger(index)}>
          {child}
        </div>
      ))}
    </div>
  );
}
