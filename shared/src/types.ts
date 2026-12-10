/** Shapes of API responses, shared so the frontend client is typed end to end. */
import type {
  LanguageCode,
  OrderStatus,
  ProductStatus,
  StoreStatus,
  WilayaRate,
} from './constants/index.js';
import type { StorePageKey, StoreSettings } from './schemas/store-settings.js';
import type { StorefrontPaymentMethod } from './schemas/storefront.js';
import type { StatsGranularity, StatsRange } from './schemas/stats.js';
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
  /** The Google Sheet new orders are copied to, if the owner connected one. */
  orderSheet: OrderSheetInfo | null;
}

export interface OrderSheetInfo {
  url: string;
  /** Spreadsheet title when it was connected. */
  title: string;
  /** Tab the orders are written to. */
  tabTitle: string;
  connectedAt: string;
  /** Last problem writing to the sheet, cleared after the next success. */
  lastError: string | null;
  lastErrorAt: string | null;
}

/** Whether the platform can write to Google Sheets, and the address to share sheets with. */
export interface SheetCapabilities {
  available: boolean;
  serviceAccountEmail: string | null;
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
  /** Optional stock keeping unit. */
  sku: string | null;
  status: ProductStatus;
  category: { id: string; name: string } | null;
  images: ProductImage[];
  /** What the choices are called ("Size"); null when the product has none. */
  optionName: string | null;
  /** A second option ("Color"); each choice is then a combination of both. */
  option2Name: string | null;
  /** Color dots for option values, such as { Red: "#dc2626" }. */
  swatches: Record<string, string>;
  /** The product's choices in order; empty when it has none. */
  variants: ProductVariant[];
  /** A pack: sold as one, made of other products (its stock is worked out from theirs). */
  isPack: boolean;
  packItems: PackItem[];
  createdAt: string;
  updatedAt: string;
}

/** One product in a pack, with what the owner needs to see in the pack form. */
export interface PackItem {
  productId: string;
  variantId: string | null;
  quantity: number;
  name: string;
  /** "Volume: 10 ml" for a product with choices. */
  variantLabel: string | null;
  /** Price of one, without the pack discount. */
  unitPrice: number;
  imageUrl: string | null;
  /** Stock of the product or of its choice. */
  stock: number;
}

/** One choice of a product, such as a size or a bottle volume. */
export interface ProductVariant {
  id: string;
  label: string;
  /** The second option's value, when the product has two options. */
  label2: string | null;
  /** Null means the product's price. */
  price: number | null;
  stock: number;
  position: number;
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

/* Storefront (public) responses. They never include owner or internal data. */

export interface StorefrontStore {
  id: string;
  name: string;
  slug: string;
  subdomain: string;
  /** The owner's connected domain, preferred for links shared outside the store. */
  customDomain: string | null;
  language: LanguageCode;
  currency: string;
  /** INACTIVE stores are shown as closed. */
  status: StoreStatus;
  logoUrl: string | null;
  theme: StoreTheme;
  /** True when `theme` is the owner's unpublished draft, shown through a preview link. */
  preview: boolean;
  contact: StoreSettings['contact'];
  payments: { cashOnDelivery: boolean; card: boolean };
  /** Footer pages, without their text (fetched per page). */
  pages: { key: StorePageKey; title: string }[];
  /** Meta Pixel to load once the shopper accepts cookies; null when none. */
  metaPixelId: string | null;
  /** Used when wilayaRates is null. */
  shippingMethods: StorefrontShippingMethod[];
  /** Per-wilaya delivery prices for DZD stores; null for every other currency. */
  wilayaRates: WilayaRate[] | null;
}

export interface StorefrontShippingMethod {
  id: string;
  name: string;
  description: string;
  price: number;
  minDays: number | null;
  maxDays: number | null;
}

export interface StorefrontCategory {
  id: string;
  slug: string;
  name: string;
  productCount: number;
  /** First image of one of its products, if any. */
  imageUrl: string | null;
}

export interface StorefrontProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  sku: string | null;
  inStock: boolean;
  /** How many can be bought (stock capped at the per-line maximum). */
  maxQuantity: number;
  /** Set when stock is low, to show "only N left". */
  lowStockCount: number | null;
  images: { url: string }[];
  category: { slug: string; name: string } | null;
  /** What the choices are called ("Size"); null when the product has none. */
  optionName: string | null;
  /** A second option ("Color"); each choice is then a combination of both. */
  option2Name: string | null;
  /** Color dots for option values, such as { Red: "#dc2626" }. */
  swatches: Record<string, string>;
  /** The choices in order, each with its own price (the product's when it has none). */
  variants: StorefrontVariant[];
  /** Set for a pack: what is in it and what it would cost bought one by one. */
  pack: StorefrontPack | null;
}

export interface StorefrontPack {
  items: {
    name: string;
    /** Null when the product is not on sale on its own (a draft), so it has no page. */
    slug: string | null;
    variantLabel: string | null;
    quantity: number;
    imageUrl: string | null;
  }[];
  /** The items' prices added up, before the pack price. */
  regularPrice: number;
}

/** One choice of a product as shoppers see it. */
export interface StorefrontVariant {
  id: string;
  label: string;
  /** The second option's value, when the product has two options. */
  label2: string | null;
  price: number;
  inStock: boolean;
  /** How many can be bought (stock capped at the per-line maximum). */
  maxQuantity: number;
}

export interface StorefrontProductDetail extends StorefrontProduct {
  related: StorefrontProduct[];
  /** Packs on sale that contain this product. */
  inPacks: StorefrontProduct[];
}

export interface StorefrontPage {
  key: StorePageKey;
  title: string;
  body: string;
}

export type CartLineStatus = 'ok' | 'unavailable' | 'insufficient_stock';

export interface CartQuoteLine {
  productId: string;
  /** The chosen choice; null for products without choices. */
  variantId: string | null;
  /** "Size: XL", shown under the product name; null without a choice. */
  variantLabel: string | null;
  slug: string;
  name: string;
  imageUrl: string | null;
  unitPrice: number;
  /** Requested quantity, lowered to what is available when stock is short. */
  quantity: number;
  maxQuantity: number;
  lineTotal: number;
  status: CartLineStatus;
}

export interface CartQuote {
  lines: CartQuoteLine[];
  subtotal: number;
  /** id is null for wilaya delivery. */
  shipping: { id: string | null; name: string; price: number } | null;
  total: number;
  /** True when every line can be ordered as requested. */
  ready: boolean;
}

export interface PlacedOrder {
  orderNumber: number;
  /** Secret used in the confirmation link. */
  token: string;
  /** Card orders: the payment page to send the shopper to. Null for cash on delivery. */
  paymentUrl: string | null;
}

export const PAYMENT_STATUSES = ['PENDING', 'SUCCEEDED', 'FAILED', 'EXPIRED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** What this server can offer for online payments. */
export interface PaymentCapabilities {
  /** True when STRIPE_SECRET_KEY is set (test keys only). */
  stripe: boolean;
}

/**
 * Address stored on an order. New standard orders keep line1, city and
 * postalCode; wilaya orders keep the wilaya and the country. The other fields
 * may appear on orders placed before checkout was simplified.
 */
export interface OrderAddress {
  line1?: string;
  line2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  /** "16 - Alger", in the store language. */
  wilaya?: string;
  country?: string;
}

export interface OrderConfirmation {
  orderNumber: number;
  status: OrderStatus;
  createdAt: string;
  currency: string;
  customerName: string;
  /** Null for wilaya orders, which ask for a phone number only. */
  customerEmail: string | null;
  customerPhone: string | null;
  shippingAddress: OrderAddress;
  shippingMethodName: string | null;
  paymentMethod: StorefrontPaymentMethod;
  /** Latest card payment, null for cash on delivery. */
  payment: { status: PaymentStatus; amount: number } | null;
  /** True when a card order is still waiting and its payment page is open. */
  canPay: boolean;
  items: {
    productId: string | null;
    name: string;
    /** "Size: XL" when a choice was made. */
    variantLabel: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  shippingCost: number;
  total: number;
}

/** One row of the admin order list. */
export interface AdminOrderSummary {
  id: string;
  orderNumber: number;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: StorefrontPaymentMethod;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  /** Total number of units in the order. */
  itemCount: number;
  total: number;
  currency: string;
}

/** Number of orders in each status, for the filter tabs. */
export type OrderStatusCounts = Record<OrderStatus, number> & { all: number };

export interface AdminOrderList extends Paginated<AdminOrderSummary> {
  counts: OrderStatusCounts;
}

/** Everything the admin shows about one order. */
export interface AdminOrder extends AdminOrderSummary {
  updatedAt: string;
  /** Opens the customer's page (see CustomerSummary.id). */
  customerId: string;
  shippingAddress: OrderAddress;
  shippingMethodName: string | null;
  items: {
    id: string;
    /** Null once the product was deleted. */
    productId: string | null;
    name: string;
    /** "Size: XL" when a choice was made. */
    variantLabel: string | null;
    sku: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  shippingCost: number;
  payments: {
    id: string;
    status: PaymentStatus;
    amount: number;
    /** Stripe PaymentIntent id once paid. */
    reference: string | null;
    createdAt: string;
  }[];
  /** When the order was copied to the store's Google Sheet, if it was. */
  sheetExportedAt: string | null;
  /** Statuses the owner may move this order to. */
  nextStatuses: OrderStatus[];
}

/**
 * A shopper, built from the contact details on their orders (there are no
 * shopper accounts). Orders with the same email, or without an email but
 * with the same phone number, belong to the same customer.
 */
export interface CustomerSummary {
  /** Opaque, URL-safe id derived from the email or phone number. */
  id: string;
  /** Name on the most recent order. */
  name: string;
  email: string | null;
  phone: string | null;
  orderCount: number;
  /** Sum of the customer's orders that were not cancelled. */
  totalSpent: number;
  firstOrderAt: string;
  lastOrderAt: string;
}

export interface CustomerDetail extends CustomerSummary {
  currency: string;
  /** Distinct delivery addresses, most recent first. */
  addresses: OrderAddress[];
  /** Up to the 100 most recent orders. */
  orders: AdminOrderSummary[];
  /** Average of the orders that were not cancelled. */
  averageOrder: number;
}

/* Dashboards */

/** Sales in one bucket of a chart: a day, a week (starting Monday) or a month, in UTC. */
export interface SalesPoint {
  /** First day of the bucket, YYYY-MM-DD. */
  date: string;
  revenue: number;
  orders: number;
}

export interface SalesTotals {
  /** Counted orders: not cancelled, and card orders only once paid. */
  orders: number;
  revenue: number;
  averageOrder: number;
  /** Units sold in counted orders. */
  itemsSold: number;
}

export interface TopProduct {
  productId: string | null;
  name: string;
  quantity: number;
  revenue: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string | null;
  stock: number;
  imageUrl: string | null;
}

/** GET /api/stores/:storeId/stats */
export interface StoreStats {
  range: StatsRange;
  granularity: StatsGranularity;
  /** Revenue is in this currency; orders placed in another one are counted apart. */
  currency: string;
  totals: SalesTotals;
  /** The same figures for the period of the same length just before. */
  previous: SalesTotals;
  series: SalesPoint[];
  /** All orders placed in the range, by status (cancelled included). */
  statusCounts: Record<OrderStatus, number>;
  payments: Record<StorefrontPaymentMethod, { orders: number; revenue: number }>;
  topProducts: TopProduct[];
  lowStock: LowStockProduct[];
  lowStockThreshold: number;
  /** Orders waiting for the owner: placed but not shipped or cancelled yet. */
  toFulfil: number;
  recentOrders: AdminOrderSummary[];
  /** Counted orders in the range priced in another currency (the store changed currency). */
  otherCurrencyOrders: number;
}

export interface StoreSalesRow {
  id: string;
  name: string;
  slug: string;
  status: StoreStatus;
  currency: string;
  orders: number;
  revenue: number;
  previousRevenue: number;
  lowStock: number;
  toFulfil: number;
}

/** GET /api/stores/stats: every store of the signed-in owner. */
export interface OwnerStats {
  range: StatsRange;
  granularity: StatsGranularity;
  /** Revenue cannot be added across currencies, so it is given per currency. */
  revenueByCurrency: { currency: string; revenue: number; previousRevenue: number }[];
  totals: { orders: number; itemsSold: number; toFulfil: number; lowStock: number };
  previous: { orders: number; itemsSold: number };
  activeStores: number;
  totalStores: number;
  /** Counted orders of all stores per bucket (revenue is left at 0: currencies differ). */
  series: SalesPoint[];
  stores: StoreSalesRow[];
  recentOrders: (AdminOrderSummary & { storeId: string; storeName: string })[];
}

/** Visitors in one bucket of a chart. A visitor counts once per day. */
export interface VisitorPoint {
  /** First day of the bucket, YYYY-MM-DD. */
  date: string;
  visitors: number;
  pageViews: number;
}

export interface VisitorTotals {
  /** Visitors per day, added up over the period. */
  visitors: number;
  pageViews: number;
}

export interface VisitorPage {
  path: string;
  /** The product's name for a product page. */
  name: string | null;
  /** Set on the all-stores dashboard, where the same path exists in several stores. */
  storeName: string | null;
  views: number;
  visitors: number;
}

/** Visitors per source (google, facebook, direct, a site's host...) or per device. */
export interface VisitorShare {
  key: string;
  visitors: number;
}

/** GET /api/stores/visitors and /api/stores/:storeId/visitors */
export interface VisitorStats {
  range: StatsRange;
  granularity: StatsGranularity;
  totals: VisitorTotals;
  previous: VisitorTotals;
  series: VisitorPoint[];
  topPages: VisitorPage[];
  sources: VisitorShare[];
  devices: VisitorShare[];
  /** Per store, on the all-stores dashboard (empty for one store). */
  stores: { id: string; name: string; visitors: number; pageViews: number }[];
}

/** GET /api/stores/visitors/live and /api/stores/:storeId/visitors/live */
export interface LiveVisitors {
  /** Visitors with a shop page open right now (seen in the last minute). */
  online: number;
  /** Pages opened in each of the last 30 minutes, oldest first. */
  minutes: number[];
  /** What the online visitors are looking at. */
  pages: { path: string; name: string | null; storeName: string | null; visitors: number }[];
  /** Online visitors per store, on the all-stores dashboard. */
  stores: { id: string; name: string; online: number }[];
  at: string;
}

/** GET /api/storefront/:slug/sitemap: what search engines may index. */
export interface StorefrontSitemap {
  products: { slug: string; updatedAt: string }[];
  categories: { slug: string }[];
  updatedAt: string;
}
