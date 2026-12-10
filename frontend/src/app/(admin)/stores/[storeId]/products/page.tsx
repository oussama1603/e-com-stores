import { Boxes, Package, Plus, SearchX } from 'lucide-react';
import Link from 'next/link';
import { stagger } from '@/lib/motion';
import { redirect } from 'next/navigation';
import { ProductRowActions } from '@/components/products/ProductRowActions';
import { ProductsToolbar } from '@/components/products/ProductsToolbar';
import { ProductThumb } from '@/components/products/ProductThumb';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { SortHeader } from '@/components/ui/SortHeader';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
import { listCategories, listProducts } from '@/lib/products';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Products' };

const PAGE_SIZE = 10;
const SORTS = ['createdAt', 'name', 'price', 'stock'] as const;
type SortColumn = (typeof SORTS)[number];

type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? '';

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { storeId } = await params;
  const raw = await searchParams;
  const store = await getStore(storeId);
  const categories = await listCategories(storeId);

  // Keep only valid values, so a hand-edited URL shows a normal page instead of an error.
  const search = first(raw.search).slice(0, 100);
  const status = ['ACTIVE', 'DRAFT'].includes(first(raw.status)) ? first(raw.status) : '';
  const category = categories.some((c) => c.id === first(raw.category)) ? first(raw.category) : '';
  const lowStock = first(raw.lowStock) === 'true';
  const sort: SortColumn = (SORTS as readonly string[]).includes(first(raw.sort))
    ? (first(raw.sort) as SortColumn)
    : 'createdAt';
  const order = first(raw.order) === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(first(raw.page), 10) || 1);

  const apiParams = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
    sortBy: sort,
    sortOrder: order,
  });
  if (search) apiParams.set('search', search);
  if (status) apiParams.set('status', status);
  if (category) apiParams.set('categoryId', category);
  if (lowStock) apiParams.set('lowStock', 'true');

  const { data: products, meta } = await listProducts(storeId, apiParams);

  const pathname = `/stores/${storeId}/products`;
  const filterParams: Record<string, string> = {};
  if (search) filterParams.search = search;
  if (status) filterParams.status = status;
  if (category) filterParams.category = category;
  if (lowStock) filterParams.lowStock = 'true';
  const linkParams = { ...filterParams };
  if (sort !== 'createdAt' || order !== 'desc') Object.assign(linkParams, { sort, order });

  if (products.length === 0 && page > 1 && meta.total > 0) {
    const p = new URLSearchParams(linkParams);
    if (meta.totalPages > 1) p.set('page', String(meta.totalPages));
    redirect(`${pathname}?${p.toString()}`);
  }

  const filtered = Object.keys(filterParams).length > 0;
  const addButton = (
    <div className="flex flex-wrap gap-2">
      <ButtonLink
        href={`${pathname}/new?type=pack`}
        variant="outline"
        icon={<Boxes className="size-4" />}
      >
        Add pack
      </ButtonLink>
      <ButtonLink href={`${pathname}/new`} icon={<Plus className="size-4" />}>
        Add product
      </ButtonLink>
    </div>
  );

  if (meta.total === 0 && !filtered) {
    return (
      <EmptyState
        icon={<Package />}
        title="No products yet"
        description="Add your first product with a name, price, stock and images. Draft products stay hidden from the storefront."
        action={addButton}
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
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          {formatNumber(store.productCount)} {store.productCount === 1 ? 'product' : 'products'} in
          this store
        </p>
        {addButton}
      </div>

      <div className="enter-up overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <ProductsToolbar categories={categories} />

        {products.length === 0 ? (
          <div className="p-6">
            <EmptyState
              className="border-0"
              icon={<SearchX />}
              title="No products match your filters"
              description="Try another search term or clear the filters."
            />
          </div>
        ) : (
          <div className="overflow-x-auto overflow-y-hidden">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs tracking-wide uppercase">
                <tr>
                  <SortHeader label="Product" column="name" {...sortProps} />
                  <th
                    scope="col"
                    className="hidden px-4 py-3 text-start font-medium text-slate-500 md:table-cell"
                  >
                    Category
                  </th>
                  <SortHeader label="Price" column="price" align="end" {...sortProps} />
                  <SortHeader label="Stock" column="stock" align="end" {...sortProps} />
                  <th scope="col" className="px-4 py-3 text-start font-medium text-slate-500">
                    Status
                  </th>
                  <SortHeader
                    label="Created"
                    column="createdAt"
                    defaultOrder="desc"
                    className="hidden lg:table-cell"
                    {...sortProps}
                  />
                  <th scope="col" className="w-12 px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product, index) => (
                  <tr
                    key={product.id}
                    style={stagger(index)}
                    className="enter-up transition-colors duration-150 hover:bg-slate-50/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ProductThumb
                          url={product.images[0]?.url}
                          alt={product.name}
                          className="size-10"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`${pathname}/${product.id}/edit`}
                            className="block max-w-xs truncate font-medium text-slate-900 no-underline hover:text-violet-700 hover:no-underline"
                            dir="auto"
                          >
                            {product.name}
                          </Link>
                          {product.isPack ? (
                            <p className="text-xs text-slate-500">
                              <Badge tone="brand">Pack</Badge> {product.packItems.length}{' '}
                              {product.packItems.length === 1 ? 'product' : 'products'}
                            </p>
                          ) : null}
                          {product.sku ? (
                            <p className="text-xs text-slate-500">{product.sku}</p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-600 md:table-cell" dir="auto">
                      {product.category?.name ?? <span className="text-slate-400">None</span>}
                    </td>
                    <td className="px-4 py-3 text-end font-medium whitespace-nowrap text-slate-900 tabular-nums">
                      {formatMoney(product.price, store.currency)}
                    </td>
                    <td className="px-4 py-3 text-end whitespace-nowrap tabular-nums">
                      {product.stock === 0 ? (
                        <Badge tone="gray">Out of stock</Badge>
                      ) : product.isLowStock ? (
                        <span className="inline-flex items-center gap-2">
                          <Badge tone="brand">Low</Badge>
                          <span className="font-medium text-slate-900">
                            {formatNumber(product.stock)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-700">{formatNumber(product.stock)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {product.status === 'ACTIVE' ? (
                        <Badge tone="brand" dot>
                          Active
                        </Badge>
                      ) : (
                        <Badge tone="gray" dot>
                          Draft
                        </Badge>
                      )}
                    </td>
                    <td className="hidden px-4 py-3 whitespace-nowrap text-slate-500 lg:table-cell">
                      {formatDate(product.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <ProductRowActions product={product} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {products.length > 0 ? (
          <div className="border-t border-slate-100 px-4 py-3">
            <Pagination
              meta={meta}
              pathname={pathname}
              baseParams={linkParams}
              itemLabel={['product', 'products']}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
