'use client';

import type { Category } from '@multistore/shared';
import { TriangleAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import { useUrlFilters } from '@/lib/use-url-filters';

export function ProductsToolbar({ categories }: { categories: Category[] }) {
  const filters = useUrlFilters();
  const status = filters.get('status');
  const categoryId = filters.get('category');
  const lowStock = filters.get('lowStock') === 'true';
  const hasFilters = Boolean(filters.get('search') || status || categoryId || lowStock);

  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
      <SearchInput
        className="flex-1"
        value={filters.search}
        onChange={(e) => filters.setSearch(e.target.value)}
        placeholder="Search by name or SKU"
        aria-label="Search products"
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
          <option value="DRAFT">Draft</option>
        </Select>
        <Select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => filters.update({ category: e.target.value })}
          className="sm:w-44"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <button
          type="button"
          aria-pressed={lowStock}
          onClick={() => filters.update({ lowStock: lowStock ? '' : 'true' })}
          className={cn(
            'flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors duration-150',
            lowStock
              ? 'border-violet-600 bg-violet-50 text-violet-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
          )}
        >
          <TriangleAlert className="size-4" aria-hidden />
          Low stock
        </button>
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={() => filters.clear(['status', 'category', 'lowStock'])}
            icon={<X className="size-4" />}
          >
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
