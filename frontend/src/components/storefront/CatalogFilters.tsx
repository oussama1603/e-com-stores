'use client';

import { STOREFRONT_SORTS, type StorefrontCategory } from '@multistore/shared';
import { Loader2, Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { cn } from '@/lib/cn';
import { useStorefront } from './StorefrontProvider';
import { sfInput } from './ui';

const SEARCH_DEBOUNCE_MS = 350;

/** Search, category, sort and stock filters, kept in the URL query string. */
export function CatalogFilters({ categories }: { categories: StorefrontCategory[] }) {
  const { messages, href } = useStorefront();
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Keep the box in step when the header search or a link changes the query.
  const urlQuery = params.get('q') ?? '';
  const [shownQuery, setShownQuery] = useState(urlQuery);
  if (urlQuery !== shownQuery) {
    setShownQuery(urlQuery);
    setQuery(urlQuery);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    const qs = next.toString();
    startTransition(() =>
      router.replace(qs ? `${href('/products')}?${qs}` : href('/products'), { scroll: false }),
    );
  };

  const onSearch = (value: string) => {
    setQuery(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() }), SEARCH_DEBOUNCE_MS);
  };

  const sortLabels: Record<(typeof STOREFRONT_SORTS)[number], string> = {
    newest: messages.catalog.sortNewest,
    'price-asc': messages.catalog.sortPriceAsc,
    'price-desc': messages.catalog.sortPriceDesc,
    name: messages.catalog.sortName,
  };
  const select = cn(sfInput, 'h-10 cursor-pointer pe-8');

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center" aria-busy={pending}>
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-(--sf-muted)"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={messages.common.searchPlaceholder}
          aria-label={messages.common.search}
          className={cn(sfInput, 'h-10 ps-9')}
        />
        {pending && (
          <Loader2
            className="absolute end-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-(--sf-muted)"
            aria-hidden
          />
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
        <label className="sr-only" htmlFor="catalog-category">
          {messages.catalog.category}
        </label>
        <select
          id="catalog-category"
          value={params.get('category') ?? ''}
          onChange={(e) => update({ category: e.target.value })}
          className={cn(select, 'sm:w-48')}
        >
          <option value="">{messages.catalog.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="catalog-sort">
          {messages.catalog.sort}
        </label>
        <select
          id="catalog-sort"
          value={params.get('sort') ?? 'newest'}
          onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}
          className={cn(select, 'sm:w-52')}
        >
          {STOREFRONT_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {sortLabels[sort]}
            </option>
          ))}
        </select>
        <label className="col-span-2 flex cursor-pointer items-center gap-2 text-sm whitespace-nowrap sm:ms-2">
          <input
            type="checkbox"
            checked={params.get('inStock') === 'true'}
            onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })}
            className="size-4 cursor-pointer accent-(--sf-primary)"
          />
          {messages.catalog.inStockOnly}
        </label>
      </div>
    </div>
  );
}
