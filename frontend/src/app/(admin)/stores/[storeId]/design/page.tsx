import type { ApiSuccess, DesignState } from '@multistore/shared';
import { DesignStudio } from '@/components/design/DesignStudio';
import { serverFetch } from '@/lib/server-api';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Design' };

export default async function StoreDesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ generate?: string }>;
}) {
  const { storeId } = await params;
  const [store, { data: state }, { generate }] = await Promise.all([
    getStore(storeId),
    serverFetch<ApiSuccess<DesignState>>(`/api/stores/${encodeURIComponent(storeId)}/design`),
    searchParams,
  ]);

  return (
    <DesignStudio
      storeId={store.id}
      slug={store.slug}
      storeName={store.name}
      language={store.language}
      initial={state}
      autoGenerate={generate === '1'}
    />
  );
}
