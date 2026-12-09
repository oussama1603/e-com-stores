import 'server-only';
import type {
  AdminOrder,
  AdminOrderList,
  ApiSuccess,
  CustomerDetail,
  CustomerSummary,
  Paginated,
} from '@multistore/shared';
import { notFound } from 'next/navigation';
import { ApiError } from './api-error';
import { serverFetch } from './server-api';

const base = (storeId: string) => `/api/stores/${encodeURIComponent(storeId)}`;

async function orNotFound<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export function listOrders(storeId: string, params: URLSearchParams) {
  return serverFetch<AdminOrderList>(`${base(storeId)}/orders?${params.toString()}`);
}

export function getOrder(storeId: string, orderId: string): Promise<AdminOrder> {
  return orNotFound(async () => {
    const { data } = await serverFetch<ApiSuccess<AdminOrder>>(
      `${base(storeId)}/orders/${encodeURIComponent(orderId)}`,
    );
    return data;
  });
}

export function listCustomers(storeId: string, params: URLSearchParams) {
  return serverFetch<Paginated<CustomerSummary>>(`${base(storeId)}/customers?${params.toString()}`);
}

export function getCustomer(storeId: string, customerId: string): Promise<CustomerDetail> {
  return orNotFound(async () => {
    const { data } = await serverFetch<ApiSuccess<CustomerDetail>>(
      `${base(storeId)}/customers/${encodeURIComponent(customerId)}`,
    );
    return data;
  });
}
