export * from './languages.js';
export * from './currencies.js';
export * from './algeria.js';
export * from './storefront.js';

export const STORE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type StoreStatus = (typeof STORE_STATUSES)[number];

export const PRODUCT_STATUSES = ['ACTIVE', 'DRAFT'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const ORDER_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Orders in these statuses do not count towards revenue. */
export const NON_REVENUE_ORDER_STATUSES: readonly OrderStatus[] = ['CANCELLED'];

export const PAGE_SIZE_DEFAULT = 10;
export const PAGE_SIZE_MAX = 100;

export const MAX_PRODUCT_IMAGES = 8;
/** Default per-image upload limit (the API's MAX_UPLOAD_MB can override it). */
export const MAX_IMAGE_UPLOAD_MB = 5;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export * from './wilaya-price-file.js';
