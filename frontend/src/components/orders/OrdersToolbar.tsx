'use client';

import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { useUrlFilters } from '@/lib/use-url-filters';

export function OrdersToolbar({ showPayment }: { showPayment: boolean }) {
  const filters = useUrlFilters();
  const payment = filters.get('payment');
  const hasFilters = Boolean(filters.get('search') || payment);

  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
      <SearchInput
        className="flex-1"
        value={filters.search}
        onChange={(e) => filters.setSearch(e.target.value)}
        placeholder="Search by order number, customer, email, phone or SKU"
        aria-label="Search orders"
        pending={filters.isPending}
      />
      {showPayment ? (
        <Select
          aria-label="Filter by payment method"
          value={payment}
          onChange={(e) => filters.update({ payment: e.target.value })}
          className="sm:w-48"
        >
          <option value="">All payment methods</option>
          <option value="CASH_ON_DELIVERY">Cash on delivery</option>
          <option value="CARD">Card</option>
        </Select>
      ) : null}
      {hasFilters ? (
        <Button
          variant="ghost"
          onClick={() => filters.clear(['payment'])}
          icon={<X className="size-4" />}
        >
          Clear
        </Button>
      ) : null}
    </div>
  );
}
