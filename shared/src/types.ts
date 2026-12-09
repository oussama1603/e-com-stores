/** Shapes of API responses, shared so the frontend client is typed end to end. */
import type { LanguageCode, ProductStatus, StoreStatus } from './constants/index.js';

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

export interface Category {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export interface ProductImage {
  id: string;
  url: string;
  storageKey: string;
  position: number;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  description: string;
  /** Decimal in the database, sent as a number with at most two decimals. */
  price: number;
  stock: number;
  /** stock is at or below the server's LOW_STOCK_THRESHOLD. */
  isLowStock: boolean;
  sku: string;
  status: ProductStatus;
  category: { id: string; name: string } | null;
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

/** Result of uploading one image, to be sent back in a product's `images`. */
export interface UploadedImage {
  url: string;
  storageKey: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    /** Field name to messages, for validation errors. */
    fields?: Record<string, string[]>;
  };
}
