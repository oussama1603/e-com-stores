'use client';

import { SearchInput } from '@/components/ui/SearchInput';
import { useUrlFilters } from '@/lib/use-url-filters';

export function CustomersToolbar() {
  const filters = useUrlFilters();
  return (
    <div className="border-b border-slate-100 p-4">
      <SearchInput
        value={filters.search}
        onChange={(e) => filters.setSearch(e.target.value)}
        placeholder="Search by name, email or phone"
        aria-label="Search customers"
        pending={filters.isPending}
      />
    </div>
  );
}
