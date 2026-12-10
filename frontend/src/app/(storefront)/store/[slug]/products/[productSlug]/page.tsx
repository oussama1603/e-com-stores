import { displayPrice, interpolate } from '@multistore/shared';
import { ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { AddToCart } from '@/components/storefront/AddToCart';
import { PixelEvent } from '@/components/storefront/MetaPixel';
import { ProductCard, ProductGrid, ProductImage } from '@/components/storefront/ProductCard';
import { ProductGallery } from '@/components/storefront/ProductGallery';
import { container, headingFont } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { fetchProduct, getStorefront } from '@/lib/storefront-api';
import {
  formatCardPrice,
  formatRegularPrice,
  formatPrice,
  storeHref,
} from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string; productSlug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const { store } = await getStorefront(slug);
  if (store.status === 'INACTIVE') return {};
  const product = await fetchProduct(store, productSlug);
  const description = product.description.replace(/\s+/g, ' ').trim().slice(0, 160);
  const image = product.images[0]?.url;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    // A page's openGraph replaces the layout's, so the shared fields are repeated here.
    openGraph: {
      type: 'website',
      siteName: store.name,
      locale: store.language,
      title: product.name,
      description,
      url: `/products/${product.slug}`,
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: { card: image ? 'summary_large_image' : 'summary' },
  };
}

const crumb = 'text-(--sf-muted) no-underline hover:text-(--sf-primary) hover:no-underline';

export default async function ProductPage({ params }: Props) {
  const { slug, productSlug } = await params;
  const sf = await getStorefront(slug);
  if (sf.store.status === 'INACTIVE') return null;
  const { store, messages, basePath } = sf;
  const product = await fetchProduct(store, productSlug);
  const money = (amount: number) => formatPrice(amount, store.currency, store.language);
  const price = displayPrice(product);
  const separator = <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden />;
  const trust = [
    {
      icon: Truck,
      title: messages.home.featureShippingTitle,
      text: messages.home.featureShippingText,
    },
    {
      icon: RotateCcw,
      title: messages.home.featureReturnsTitle,
      text: messages.home.featureReturnsText,
    },
    {
      icon: ShieldCheck,
      title: messages.home.featureSecureTitle,
      text: store.payments.card
        ? messages.home.featureSecureText
        : messages.checkout.cashOnDeliveryHint,
    },
  ];

  return (
    <div className={cn(container, 'py-8 sm:py-12')}>
      <nav aria-label="Breadcrumb" className="enter-up mb-8 text-sm text-(--sf-muted)">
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
        <div className="enter-up md:sticky md:top-24 md:self-start" style={stagger(0)}>
          <ProductGallery
            images={
              // A pack without its own pictures shows its products'.
              product.images.length > 0 || !product.pack
                ? product.images
                : product.pack.items.flatMap((i) => (i.imageUrl ? [{ url: i.imageUrl }] : []))
            }
            name={product.name}
          />
        </div>

        <div className="flex flex-col">
          {product.category && (
            <Link
              href={`${storeHref(basePath, '/products')}?category=${product.category.slug}`}
              style={stagger(1)}
              className="enter-up mb-3 w-fit rounded-full bg-(--sf-primary-soft) px-3 py-1 text-xs font-semibold tracking-wide text-(--sf-primary) uppercase no-underline hover:no-underline"
            >
              {product.category.name}
            </Link>
          )}
          <h1
            style={stagger(2)}
            className={cn(
              headingFont,
              'enter-up text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl',
            )}
          >
            {product.name}
          </h1>
          <PixelEvent
            event="ViewContent"
            params={{
              content_type: 'product',
              content_ids: [product.id],
              content_name: product.name,
              value: price.amount,
              currency: store.currency,
            }}
          />

          <div style={stagger(3)} className="enter-up mt-5 flex flex-wrap items-center gap-3">
            <p className="text-3xl font-bold text-(--sf-primary)">
              {price.from
                ? interpolate(messages.product.priceFrom, { price: money(price.amount) })
                : money(price.amount)}
            </p>
            {product.pack && product.pack.regularPrice > product.price && (
              <>
                <s className="text-lg text-(--sf-muted)">{money(product.pack.regularPrice)}</s>
                <span className="rounded-full bg-(--sf-primary-soft) px-3 py-1 text-sm font-semibold text-(--sf-primary)">
                  {interpolate(messages.product.youSave, {
                    amount: money(product.pack.regularPrice - product.price),
                  })}
                </span>
              </>
            )}
            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium',
                !product.inStock
                  ? 'bg-red-50 text-red-700'
                  : product.lowStockCount !== null
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-emerald-50 text-emerald-700',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'soft-pulse size-2 rounded-full',
                  !product.inStock
                    ? 'bg-red-500 text-red-500/40'
                    : product.lowStockCount !== null
                      ? 'bg-amber-500 text-amber-500/40'
                      : 'bg-emerald-500 text-emerald-500/40',
                )}
              />
              {!product.inStock
                ? messages.product.outOfStock
                : product.lowStockCount !== null
                  ? interpolate(messages.product.lowStock, { count: product.lowStockCount })
                  : messages.product.inStock}
            </span>
          </div>

          {product.pack && (
            <section
              style={stagger(4)}
              className="enter-up mt-6 rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface) p-4"
            >
              <h2 className={cn(headingFont, 'mb-3 text-base font-semibold')}>
                {messages.product.packContents}
              </h2>
              <ul className="flex flex-col gap-3">
                {product.pack.items.map((item, index) => {
                  const body = (
                    <>
                      <ProductImage
                        url={item.imageUrl}
                        alt=""
                        className="size-12 shrink-0 rounded-(--sf-radius) object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium" dir="auto">
                          {item.name}
                        </span>
                        {item.variantLabel && (
                          <span className="block text-xs text-(--sf-muted)" dir="auto">
                            {item.variantLabel}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        ×{item.quantity}
                      </span>
                    </>
                  );
                  return (
                    <li key={index}>
                      {item.slug ? (
                        <Link
                          href={storeHref(basePath, `/products/${item.slug}`)}
                          className="flex items-center gap-3 text-(--sf-text) no-underline hover:text-(--sf-primary) hover:no-underline"
                        >
                          {body}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <div style={stagger(4)} className="enter-up mt-8">
            <AddToCart product={product} />
          </div>

          <ul
            style={stagger(5)}
            className="enter-up mt-6 grid gap-3 rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface) p-4 sm:grid-cols-3"
          >
            {trust.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3 sm:flex-col sm:gap-2">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-(--sf-primary-soft) text-(--sf-primary)">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-xs text-(--sf-muted)">{text}</span>
                </span>
              </li>
            ))}
          </ul>

          {product.description && (
            <section
              style={stagger(6)}
              className="enter-up mt-8 border-t border-(--sf-border) pt-6"
            >
              <h2 className={cn(headingFont, 'mb-3 text-lg font-semibold')}>
                {messages.product.description}
              </h2>
              <p className="leading-relaxed whitespace-pre-line text-(--sf-muted)">
                {product.description}
              </p>
            </section>
          )}
          {product.sku && (
            <p style={stagger(7)} className="enter-up mt-6 text-xs text-(--sf-muted)">
              {messages.product.sku}: <span dir="ltr">{product.sku}</span>
            </p>
          )}
        </div>
      </div>

      {product.inPacks.length > 0 && (
        <section className="reveal mt-24">
          <h2 className={cn(headingFont, 'mb-8 text-2xl font-semibold tracking-tight sm:text-3xl')}>
            {messages.product.inPacks}
          </h2>
          <ProductGrid columns={4}>
            {product.inPacks.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                theme={store.theme}
                messages={messages}
                href={storeHref(basePath, `/products/${item.slug}`)}
                price={formatCardPrice(item, store.currency, store.language)}
                regularPrice={formatRegularPrice(item, store.currency, store.language)}
              />
            ))}
          </ProductGrid>
        </section>
      )}

      {product.related.length > 0 && (
        <section className="reveal mt-24">
          <h2 className={cn(headingFont, 'mb-8 text-2xl font-semibold tracking-tight sm:text-3xl')}>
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
                price={formatCardPrice(item, store.currency, store.language)}
                regularPrice={formatRegularPrice(item, store.currency, store.language)}
              />
            ))}
          </ProductGrid>
        </section>
      )}
    </div>
  );
}
