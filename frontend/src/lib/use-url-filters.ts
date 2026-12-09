'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';

const SEARCH_DEBOUNCE_MS = 300;

/**
 * List filters stored in the URL query string. Changing a filter replaces the URL
 * (the server re-renders the list) and resets pagination. The search box is
 * debounced so the list does not reload on every keystroke.
 */
export function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [search, setSearchState] = useState(searchParams.get('search') ?? '');
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(debounce.current), []);

  const update = useCallback(
    (changes: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      params.delete('page');
      const qs = params.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [pathname, router, searchParams],
  );

  const setSearch = useCallback(
    (value: string) => {
      setSearchState(value);
      clearTimeout(debounce.current);
      debounce.current = setTimeout(() => update({ search: value.trim() }), SEARCH_DEBOUNCE_MS);
    },
    [update],
  );

  /** Clears the given keys (and the search box) at once. */
  const clear = useCallback(
    (keys: string[]) => {
      clearTimeout(debounce.current);
      setSearchState('');
      update(Object.fromEntries(['search', ...keys].map((k) => [k, ''])));
    },
    [update],
  );

  return {
    get: (key: string) => searchParams.get(key) ?? '',
    search,
    setSearch,
    update,
    clear,
    isPending,
  };
}
