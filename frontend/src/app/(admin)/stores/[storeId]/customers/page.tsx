import { CUSTOMER_SORTS, type CustomerSort } from '@multistore/shared';
import { SearchX, Users } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CustomersToolbar } from '@/components/orders/CustomersToolbar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { SortHeader } from '@/components/ui/SortHeader';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { listCustomers } from '@/lib/orders';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Customers' };

const PAGE_SIZE = 20;
type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? '';

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { storeId } = await params;
  const raw = await searchParams;
  const store = await getStore(storeId);

  const search = first(raw.search).slice(0, 100);
  const sort: CustomerSort = (CUSTOMER_SORTS as readonly string[]).includes(first(raw.sort))
    ? (first(raw.sort) as CustomerSort)
    : 'lastOrderAt';
  const order = first(raw.order) === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(first(raw.page), 10) || 1);

  const apiParams = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
    sortBy: sort,
    sortOrder: order,
  });
  if (search) apiParams.set('search', search);
  const { data: customers, meta } = await listCustomers(storeId, apiParams);

  const pathname = `/stores/${storeId}/customers`;
  const filterParams: Record<string, string> = search ? { search } : {};
  const linkParams = { ...filterParams };
  if (sort !== 'lastOrderAt' || order !== 'desc') Object.assign(linkParams, { sort, order });

  if (customers.length === 0 && page > 1 && meta.total > 0) {
    const p = new URLSearchParams(linkParams);
    if (meta.totalPages > 1) p.set('page', String(meta.totalPages));
    redirect(`${pathname}?${p.toString()}`);
  }

  if (meta.total === 0 && !search) {
    return (
      <EmptyState
        icon={<Users />}
        title="No customers yet"
        description="Everyone who orders from your store shows up here, grouped by email address (or phone number when there is no email)."
      />
    );
  }

  const sortProps = {
    currentSort: sort,
    currentOrder: order,
    pathname,
    baseParams: filterParams,
  } as const;

  return (
    <>
      <p className="mb-4 text-sm text-slate-500">
        {formatNumber(meta.total)} {meta.total === 1 ? 'customer' : 'customers'}
        {search ? ' match your search' : ' have ordered from this store'}. Shoppers do not have
        accounts: orders with the same email, or the same phone number, are grouped together.
      </p>

      <div className="enter-up overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <CustomersToolbar />
        {customers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              className="border-0"
              icon={<SearchX />}
              title="No customers match"
              description="Try another name, email or phone number."
            />
          </div>
        ) : (
          <div className="overflow-x-auto overflow-y-hidden">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs tracking-wide uppercase">
                <tr>
                  <SortHeader label="Customer" column="name" {...sortProps} />
                  <SortHeader
                    label="Orders"
                    column="orderCount"
                    align="end"
                    defaultOrder="desc"
                    {...sortProps}
                  />
                  <SortHeader
                    label="Total spent"
                    column="totalSpent"
                    align="end"
                    defaultOrder="desc"
                    {...sortProps}
                  />
                  <SortHeader
                    label="Last order"
                    column="lastOrderAt"
                    defaultOrder="desc"
                    className="hidden md:table-cell"
                    {...sortProps}
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((customer, index) => (
                  <tr
                    key={customer.id}
                    style={stagger(index)}
                    className="enter-up group relative transition-colors duration-150 hover:bg-violet-50/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
                          {customer.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`${pathname}/${customer.id}`}
                            className="block max-w-64 truncate font-medium text-slate-900 no-underline group-hover:text-violet-700 after:absolute after:inset-0 hover:no-underline"
                            dir="auto"
                          >
                            {customer.name}
                          </Link>
                          <p className="m-0 max-w-64 truncate text-xs text-slate-500" dir="ltr">
                            {[customer.email, customer.phone].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-end text-slate-700 tabular-nums">
                      {formatNumber(customer.orderCount)}
                    </td>
                    <td className="px-4 py-3 text-end font-semibold whitespace-nowrap text-slate-900 tabular-nums">
                      {formatMoney(customer.totalSpent, store.currency)}
                    </td>
                    <td className="hidden px-4 py-3 whitespace-nowrap text-slate-500 md:table-cell">
                      {formatDate(customer.lastOrderAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {customers.length > 0 ? (
          <div className="border-t border-slate-100 px-4 py-3">
            <Pagination
              meta={meta}
              pathname={pathname}
              baseParams={linkParams}
              itemLabel={['customer', 'customers']}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
