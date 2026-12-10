import { isLanguageCode } from '@multistore/shared';
import { Plus, SearchX, Store } from 'lucide-react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { StoreCard } from '@/components/stores/StoreCard';
import { type STORE_SORTS, StoresToolbar } from '@/components/stores/StoresToolbar';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { listStores } from '@/lib/stores';

export const metadata: Metadata = { title: 'My Stores' };

const PAGE_SIZE = 12;

const SORT_TO_API: Record<keyof typeof STORE_SORTS, { sortBy: string; sortOrder: string }> = {
  newest: { sortBy: 'createdAt', sortOrder: 'desc' },
  oldest: { sortBy: 'createdAt', sortOrder: 'asc' },
  'name-asc': { sortBy: 'name', sortOrder: 'asc' },
  'name-desc': { sortBy: 'name', sortOrder: 'desc' },
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;

  // Keep only valid values, so a hand-edited URL shows a normal page instead of an error.
  const search = first(raw.search).slice(0, 100);
  const status = ['ACTIVE', 'INACTIVE'].includes(first(raw.status)) ? first(raw.status) : '';
  const language = isLanguageCode(first(raw.language)) ? first(raw.language) : '';
  const sortKey = (
    first(raw.sort) in SORT_TO_API ? first(raw.sort) : 'newest'
  ) as keyof typeof SORT_TO_API;
  const page = Math.max(1, Number.parseInt(first(raw.page), 10) || 1);

  const apiParams = new URLSearchParams({
    page: String(page),
    pageSize: String(PAGE_SIZE),
    ...SORT_TO_API[sortKey],
  });
  if (search) apiParams.set('search', search);
  if (status) apiParams.set('status', status);
  if (language) apiParams.set('language', language);

  const { data: stores, meta } = await listStores(apiParams);

  const filtered = Boolean(search || status || language);

  const linkParams: Record<string, string> = {};
  if (search) linkParams.search = search;
  if (status) linkParams.status = status;
  if (language) linkParams.language = language;
  if (sortKey !== 'newest') linkParams.sort = sortKey;

  // A page past the end (e.g. after deleting the last store on it): go to the last page.
  if (stores.length === 0 && page > 1 && meta.total > 0) {
    const params = new URLSearchParams(linkParams);
    if (meta.totalPages > 1) params.set('page', String(meta.totalPages));
    const qs = params.toString();
    redirect(qs ? `/stores?${qs}` : '/stores');
  }

  const createButton = (
    <ButtonLink href="/stores/new" icon={<Plus className="size-4" />}>
      Create store
    </ButtonLink>
  );

  // A brand-new account: no toolbar, just an invitation to create a store.
  if (meta.total === 0 && !filtered) {
    return (
      <>
        <PageHeader title="My Stores" description="Every store you own, in one place." />
        <EmptyState
          icon={<Store />}
          title="You have no stores yet"
          description="Create your first store in seconds: choose a name and a language, and the storefront is ready to stock."
          action={createButton}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="My Stores"
        description="Every store you own, in one place."
        actions={createButton}
      />
      <StoresToolbar />

      {stores.length === 0 ? (
        <EmptyState
          icon={<SearchX />}
          title="No stores match your filters"
          description="Try a different search term, or clear the filters to see all of your stores."
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {stores.map((store, index) => (
              <StoreCard key={store.id} store={store} index={index} />
            ))}
          </div>
          <div className="mt-8">
            <Pagination
              meta={meta}
              pathname="/stores"
              baseParams={linkParams}
              itemLabel={['store', 'stores']}
            />
          </div>
        </>
      )}
    </>
  );
}
