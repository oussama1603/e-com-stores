import { interpolate, pluralize, storefrontProductQuerySchema } from '@multistore/shared';
import { PixelEvent } from '@/components/storefront/MetaPixel';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogFilters } from '@/components/storefront/CatalogFilters';
import { ProductCard, ProductGrid } from '@/components/storefront/ProductCard';
import { container, headingFont, sfButton } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { fetchCategories, fetchProducts, getStorefront } from '@/lib/storefront-api';
import { formatCardPrice, formatRegularPrice, storeHref } from '@/lib/storefront-format';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.catalog.title, alternates: { canonical: '/products' } };
}

const FILTER_KEYS = ['q', 'category', 'sort', 'inStock', 'page'] as const;

export default async function CatalogPage({ params, searchParams }: Props) {
  const sf = await getStorefront((await params).slug);
  if (sf.store.status === 'INACTIVE') return null;
  const { store, messages, basePath } = sf;

  const raw = await searchParams;
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = raw[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  const parsed = storefrontProductQuerySchema.safeParse(Object.fromEntries(query));
  const filters = parsed.success ? parsed.data : storefrontProductQuerySchema.parse({});

  const [categories, result] = await Promise.all([
    fetchCategories(store),
    fetchProducts(store, query),
  ]);
  const { data: products, meta } = result;
  const activeCategory = categories.find((c) => c.slug === filters.category);
  const filtered = Boolean(filters.q || filters.category || filters.inStock);
  const listHref = storeHref(basePath, '/products');
  const pageHref = (page: number) => {
    const next = new URLSearchParams(query);
    if (page > 1) next.set('page', String(page));
    else next.delete('page');
    const qs = next.toString();
    return qs ? `${listHref}?${qs}` : listHref;
  };

  return (
    <div className={cn(container, 'py-10 sm:py-12')}>
      <header className="mb-8">
        <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>
          {activeCategory?.name ?? messages.catalog.title}
        </h1>
        <p className="mt-2 text-sm text-(--sf-muted)">
          {filters.q ? <PixelEvent event="Search" params={{ search_string: filters.q }} /> : null}
          {filters.q && (
            <span className="me-2">
              {interpolate(messages.catalog.resultsFor, { query: filters.q })}
            </span>
          )}
          {pluralize(store.language, messages.catalog.productCount, meta.total)}
        </p>
      </header>

      <div className="mb-8">
        <CatalogFilters categories={categories} />
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center rounded-(--sf-radius) border border-dashed border-(--sf-border) px-6 py-20 text-center">
          <SearchX className="size-10 text-(--sf-muted)" aria-hidden />
          <h2 className={cn(headingFont, 'mt-4 text-lg font-semibold')}>
            {filtered ? messages.catalog.noResultsTitle : messages.home.emptyTitle}
          </h2>
          <p className="mt-1 text-sm text-(--sf-muted)">
            {filtered ? messages.catalog.noResultsBody : messages.home.emptyBody}
          </p>
          {filtered && (
            <Link href={listHref} className={sfButton({ variant: 'outline' }, 'mt-6')}>
              {messages.catalog.clearFilters}
            </Link>
          )}
        </div>
      ) : (
        <ProductGrid columns={4}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              theme={store.theme}
              messages={messages}
              href={storeHref(basePath, `/products/${product.slug}`)}
              price={formatCardPrice(product, store.currency, store.language)}
              regularPrice={formatRegularPrice(product, store.currency, store.language)}
            />
          ))}
        </ProductGrid>
      )}

      {meta.totalPages > 1 && (
        <nav
          aria-label={interpolate(messages.catalog.pageOf, {
            page: meta.page,
            total: meta.totalPages,
          })}
          className="mt-12 flex items-center justify-between gap-4 border-t border-(--sf-border) pt-6"
        >
          {meta.page > 1 ? (
            <Link
              href={pageHref(meta.page - 1)}
              className={sfButton({ variant: 'outline', size: 'sm' })}
            >
              <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden />
              {messages.catalog.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-(--sf-muted)">
            {interpolate(messages.catalog.pageOf, { page: meta.page, total: meta.totalPages })}
          </span>
          {meta.page < meta.totalPages ? (
            <Link
              href={pageHref(meta.page + 1)}
              className={sfButton({ variant: 'outline', size: 'sm' })}
            >
              {messages.catalog.next}
              <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
