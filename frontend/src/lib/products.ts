import 'server-only';
import type { ApiSuccess, Category, Paginated, Product } from '@multistore/shared';
import { notFound } from 'next/navigation';
import { ApiError } from './api-error';
import { serverFetch } from './server-api';

const base = (storeId: string) => `/api/stores/${encodeURIComponent(storeId)}`;

export function listProducts(storeId: string, params: URLSearchParams) {
  return serverFetch<Paginated<Product>>(`${base(storeId)}/products?${params.toString()}`);
}

export async function getProduct(storeId: string, productId: string): Promise<Product> {
  try {
    const { data } = await serverFetch<ApiSuccess<Product>>(
      `${base(storeId)}/products/${encodeURIComponent(productId)}`,
    );
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function listCategories(storeId: string): Promise<Category[]> {
  const { data } = await serverFetch<ApiSuccess<Category[]>>(`${base(storeId)}/categories`);
  return data;
}
