/** Shapes of API responses, shared so the frontend client is typed end to end. */
import type { LanguageCode, ProductStatus, StoreStatus } from './constants/index.js';
import type { StoreSettings } from './schemas/store-settings.js';
import type { StoreTheme } from './schemas/theme.js';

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
  /** Host label of the storefront: <subdomain>.<root domain>. */
  subdomain: string;
  language: LanguageCode;
  currency: string;
  status: StoreStatus;
  productCount: number;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingMethod {
  id: string;
  name: string;
  description: string;
  /** Decimal in the database, sent as a number with at most two decimals. */
  price: number;
  minDays: number | null;
  maxDays: number | null;
  isActive: boolean;
  position: number;
}

/** One store with everything the admin needs to show and edit it. */
export interface StoreDetail extends StoreSummary {
  customDomain: string | null;
  logoUrl: string | null;
  theme: StoreTheme;
  /** An unpublished theme waiting in the preview, if any. */
  hasThemeDraft: boolean;
  settings: StoreSettings;
  shippingMethods: ShippingMethod[];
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
