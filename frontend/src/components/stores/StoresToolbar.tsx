'use client';

import { SUPPORTED_LANGUAGES } from '@multistore/shared';
import { Loader2, Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';

export const STORE_SORTS = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  'name-asc': 'Name A to Z',
  'name-desc': 'Name Z to A',
} as const;

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Search, filters and sort for "My Stores". State lives in the URL, so the
 * server renders the filtered list and the view can be bookmarked or shared.
 */
export function StoresToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  const status = searchParams.get('status') ?? '';
  const language = searchParams.get('language') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const hasFilters = Boolean(searchParams.get('search') || status || language);

  function update(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    // Any change of criteria starts again from the first page.
    params.delete('page');
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function onSearchChange(value: string) {
    setSearch(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => update({ search: value.trim() }), SEARCH_DEBOUNCE_MS);
  }

  useEffect(() => () => clearTimeout(debounce.current), []);

  function clearAll() {
    clearTimeout(debounce.current);
    setSearch('');
    update({ search: '', status: '', language: '' });
  }

  return (
    <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-slate-400">
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Search className="size-4" aria-hidden />
          )}
        </span>
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search stores by name or URL"
          aria-label="Search stores"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white ps-9 pe-3 text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <Select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => update({ status: e.target.value })}
          className="sm:w-36"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </Select>
        <Select
          aria-label="Filter by language"
          value={language}
          onChange={(e) => update({ language: e.target.value })}
          className="sm:w-40"
        >
          <option value="">All languages</option>
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Sort stores"
          value={sort}
          onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}
          className="col-span-2 sm:col-span-1 sm:w-40"
        >
          {Object.entries(STORE_SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={clearAll}
            icon={<X className="size-4" />}
            className="col-span-2 sm:col-span-1"
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
