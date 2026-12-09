'use client';

import { SUPPORTED_LANGUAGES } from '@multistore/shared';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { useUrlFilters } from '@/lib/use-url-filters';

export const STORE_SORTS = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  'name-asc': 'Name A to Z',
  'name-desc': 'Name Z to A',
} as const;

/**
 * Search, filters and sort for "My Stores". State lives in the URL, so the
 * server renders the filtered list and the view can be bookmarked or shared.
 */
export function StoresToolbar() {
  const filters = useUrlFilters();
  const status = filters.get('status');
  const language = filters.get('language');
  const sort = filters.get('sort') || 'newest';
  const hasFilters = Boolean(filters.get('search') || status || language);

  return (
    <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
      <SearchInput
        className="flex-1"
        value={filters.search}
        onChange={(e) => filters.setSearch(e.target.value)}
        placeholder="Search stores by name or URL"
        aria-label="Search stores"
        pending={filters.isPending}
      />

      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <Select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => filters.update({ status: e.target.value })}
          className="sm:w-36"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </Select>
        <Select
          aria-label="Filter by language"
          value={language}
          onChange={(e) => filters.update({ language: e.target.value })}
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
          onChange={(e) =>
            filters.update({ sort: e.target.value === 'newest' ? '' : e.target.value })
          }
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
            onClick={() => filters.clear(['status', 'language'])}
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
