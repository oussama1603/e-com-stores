import 'server-only';
import type { ApiSuccess, Paginated, StoreDetail, StoreSummary } from '@multistore/shared';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from './api-error';
import { serverFetch } from './server-api';

/** One store owned by the signed-in user, or the 404 page. Cached per render. */
export const getStore = cache(async (storeId: string): Promise<StoreDetail> => {
  try {
    const { data } = await serverFetch<ApiSuccess<StoreDetail>>(
      `/api/stores/${encodeURIComponent(storeId)}`,
    );
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

export function listStores(params: URLSearchParams): Promise<Paginated<StoreSummary>> {
  return serverFetch<Paginated<StoreSummary>>(`/api/stores?${params.toString()}`);
}
