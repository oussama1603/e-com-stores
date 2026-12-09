import { interpolate } from '@multistore/shared';
import { ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AddToCart } from '@/components/storefront/AddToCart';
import { ProductCard, ProductGrid } from '@/components/storefront/ProductCard';
import { ProductGallery } from '@/components/storefront/ProductGallery';
import { container, headingFont } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { fetchProduct, getStorefront } from '@/lib/storefront-api';
import { formatPrice, storeHref } from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string; productSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const { store } = await getStorefront(slug);
  if (store.status === 'INACTIVE') return {};
  const product = await fetchProduct(store, productSlug);
  return { title: product.name, description: product.description.slice(0, 160) };
}

const crumb = 'text-(--sf-muted) no-underline hover:text-(--sf-primary) hover:no-underline';

export default async function ProductPage({ params }: Props) {
  const { slug, productSlug } = await params;
  const sf = await getStorefront(slug);
  if (sf.store.status === 'INACTIVE') return null;
  const { store, messages, basePath } = sf;
  const product = await fetchProduct(store, productSlug);
  const money = (amount: number) => formatPrice(amount, store.currency, store.language);
  const separator = <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden />;

  return (
    <div className={cn(container, 'py-8 sm:py-12')}>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-(--sf-muted)">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={storeHref(basePath, '/')} className={crumb}>
              {messages.common.home}
            </Link>
          </li>
          <li aria-hidden>{separator}</li>
          <li>
            <Link href={storeHref(basePath, '/products')} className={crumb}>
              {messages.common.shop}
            </Link>
          </li>
          {product.category && (
            <>
              <li aria-hidden>{separator}</li>
              <li>
                <Link
                  href={`${storeHref(basePath, '/products')}?category=${product.category.slug}`}
                  className={crumb}
                >
                  {product.category.name}
                </Link>
              </li>
            </>
          )}
        </ol>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <ProductGallery images={product.images} name={product.name} />

        <div>
          <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>
            {product.name}
          </h1>
          <p className="mt-3 text-2xl font-semibold">{money(product.price)}</p>

          <p className="mt-4 text-sm font-medium">
            {!product.inStock ? (
              <span className="text-red-600">{messages.product.outOfStock}</span>
            ) : product.lowStockCount !== null ? (
              <span className="text-amber-700">
                {interpolate(messages.product.lowStock, { count: product.lowStockCount })}
              </span>
            ) : (
              <span className="text-emerald-700">{messages.product.inStock}</span>
            )}
          </p>

          <div className="mt-6">
            <AddToCart product={product} />
          </div>

          {product.description && (
            <section className="mt-8 border-t border-(--sf-border) pt-6">
              <h2 className={cn(headingFont, 'mb-3 text-base font-semibold')}>
                {messages.product.description}
              </h2>
              <p className="whitespace-pre-line text-(--sf-muted)">{product.description}</p>
            </section>
          )}
          {product.sku && (
            <p className="mt-6 text-xs text-(--sf-muted)">
              {messages.product.sku}: <span dir="ltr">{product.sku}</span>
            </p>
          )}
        </div>
      </div>

      {product.related.length > 0 && (
        <section className="mt-20">
          <h2 className={cn(headingFont, 'mb-8 text-2xl font-semibold tracking-tight')}>
            {messages.product.relatedTitle}
          </h2>
          <ProductGrid columns={4}>
            {product.related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                theme={store.theme}
                messages={messages}
                href={storeHref(basePath, `/products/${item.slug}`)}
                price={money(item.price)}
              />
            ))}
          </ProductGrid>
        </section>
      )}
    </div>
  );
}
