/** Shapes of API responses, shared so the frontend client is typed end to end. */
import type { LanguageCode, StoreStatus } from './constants/index.js';

export interface ApiSuccess<T> {
  data: T;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

/** The signed-in user as returned by /api/auth/me. Never includes the password hash. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

/** A store as listed in "My Stores" and shown in the store header. */
export interface StoreSummary {
  id: string;
  name: string;
  slug: string;
  language: LanguageCode;
  currency: string;
  status: StoreStatus;
  productCount: number;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    /** Field name to messages, for validation errors. */
    fields?: Record<string, string[]>;
  };
}
