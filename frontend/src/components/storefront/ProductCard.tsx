import type { Messages, StoreTheme, StorefrontProduct } from '@multistore/shared';
import { ImageOff } from 'lucide-react';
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
  bordered: 'border border-(--sf-border) bg-(--sf-surface)',
  elevated:
    'bg-(--sf-surface) shadow-[0_1px_3px_rgb(15_23_42/0.08)] hover:shadow-[0_8px_24px_rgb(15_23_42/0.10)]',
};

export function ProductImage({
  url,
  alt,
  className,
}: {
  url: string | undefined | null;
  alt: string;
  className?: string;
}) {
  if (!url) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-(--sf-primary-soft) text-(--sf-primary)',
          className,
        )}
      >
        <ImageOff className="size-8 opacity-60" aria-hidden />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" className={cn('object-cover', className)} />;
}

export function ProductCard({
  product,
  theme,
  messages,
  href,
  price,
}: {
  product: StorefrontProduct;
  theme: StoreTheme;
  messages: Messages;
  href: string;
  price: string;
}) {
  const { style, imageAspect } = theme.productCard;
  const padded = style !== 'minimal';

  return (
    <Link
      href={href}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-(--sf-radius) text-(--sf-text) no-underline transition-shadow hover:no-underline',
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
        <ProductImage
          url={product.images[0]?.url}
          alt={product.name}
          className="size-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!product.inStock && (
          <span className="absolute start-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white">
            {messages.product.outOfStock}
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
            'line-clamp-2 text-sm font-medium group-hover:text-(--sf-primary)',
          )}
        >
          {product.name}
        </h3>
        <span className="mt-auto pt-1 text-sm font-semibold">{price}</span>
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
