/**
 * Public storefront: what visitors can read and do in a store. Only active
 * products are visible, prices always come from the database, and nothing
 * about the owner or other stores is returned.
 */
import { readSwatches } from '../products/products.service.js';
import {
  getMessages,
  getWilaya,
  packContentsLabel,
  packStock,
  getWilayaRates,
  MAX_LINE_QUANTITY,
  usesWilayaDelivery,
  variantLabel,
  wilayaLabel,
  parseStoreSettings,
  parseStoreTheme,
  storeThemeSchema,
  STORE_PAGE_KEYS,
  type CartQuote,
  type CartQuoteInput,
  type CartQuoteLine,
  type CheckoutInput,
  type OrderAddress,
  type WilayaDeliveryInput,
  type LanguageCode,
  type OrderConfirmation,
  type Paginated,
  type PlacedOrder,
  type StorePageKey,
  type StorefrontCategory,
  type StorefrontPage,
  type StorefrontPack,
  type StorefrontProduct,
  type StorefrontProductDetail,
  type StorefrontProductQuery,
  type StorefrontSitemap,
  type StorefrontStore,
} from '@multistore/shared';
import { queueStoreExport } from '../order-sheets/order-sheets.service.js';
import { env } from '../../config/env.js';
import { type Prisma, type Store } from '../../generated/prisma/client.js';
import { verifyThemePreview } from '../../lib/jwt.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';
import { syncPackStock, type PackContent } from '../../utils/stock.js';
import { paginated, toSkipTake } from '../../utils/pagination.js';
import { logger } from '../../lib/logger.js';
import {
  isCardAvailable,
  openCheckoutUrl,
  releaseUnpaidOrder,
  startCheckout,
  syncOrderPayments,
} from '../payments/payments.service.js';

const toCents = (value: Prisma.Decimal | number) => Math.round(Number(value.toString()) * 100);
const fromCents = (cents: number) => cents / 100;

/* Store */

export async function resolveStore(
  key: string,
  by: 'slug' | 'subdomain',
  previewToken?: string,
): Promise<StorefrontStore> {
  const store = await prisma.store.findUnique({
    where: by === 'slug' ? { slug: key } : { subdomain: key },
    include: {
      shippingMethods: {
        where: { isActive: true },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });
  if (!store) throw HttpError.notFound('Store not found');

  const settings = parseStoreSettings(store.settings, store.language, store.name);
  // The draft theme is only shown with a preview token issued for this very store.
  const draft =
    previewToken && store.themeDraft !== null && verifyThemePreview(previewToken) === store.id
      ? storeThemeSchema.safeParse(store.themeDraft)
      : null;
  const preview = draft?.success === true;
  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    subdomain: store.subdomain,
    customDomain: store.customDomain,
    language: store.language as LanguageCode,
    currency: store.currency,
    status: store.status,
    logoUrl: store.logoUrl,
    theme: draft?.success ? draft.data : parseStoreTheme(store.theme),
    preview,
    contact: settings.contact,
    payments: {
      cashOnDelivery: settings.payments.cashOnDelivery,
      card: isCardAvailable(store),
    },
    pages: STORE_PAGE_KEYS.map((key) => ({ key, title: settings.pages[key].title })),
    metaPixelId: settings.tracking.metaPixelId,
    shippingMethods: store.shippingMethods.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      price: Number(m.price.toString()),
      minDays: m.minDays,
      maxDays: m.maxDays,
    })),
    wilayaRates: usesWilayaDelivery(store.currency)
      ? getWilayaRates(settings.wilayaDelivery)
      : null,
  };
}

export function getPage(store: Store, key: string): StorefrontPage {
  if (!(STORE_PAGE_KEYS as readonly string[]).includes(key)) {
    throw HttpError.notFound('Page not found');
  }
  const settings = parseStoreSettings(store.settings, store.language, store.name);
  const page = settings.pages[key as StorePageKey];
  return { key: key as StorePageKey, title: page.title, body: page.body };
}

/* Catalog */

/** A pack's products, with what the shop shows of them. */
const packItemsInclude = {
  orderBy: { position: 'asc' },
  include: {
    product: {
      select: {
        name: true,
        slug: true,
        status: true,
        price: true,
        optionName: true,
        option2Name: true,
        images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
      },
    },
    variant: true,
  },
} satisfies Prisma.Product$packItemsArgs;

const productInclude = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { position: 'asc' }, select: { url: true } },
  variants: { orderBy: { position: 'asc' } },
  packItems: packItemsInclude,
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;
type PackItemRow = ProductRow['packItems'][number];

const packItemLabel = (item: PackItemRow) =>
  item.variant ? variantLabel(item.product, item.variant) : null;

function toStorefrontPack(row: ProductRow): StorefrontPack | null {
  if (!row.isPack) return null;
  let regularCents = 0;
  const items = row.packItems.map((item) => {
    regularCents += toCents(item.variant?.price ?? item.product.price) * item.quantity;
    return {
      name: item.product.name,
      slug: item.product.status === 'ACTIVE' ? item.product.slug : null,
      variantLabel: packItemLabel(item),
      quantity: item.quantity,
      imageUrl: item.product.images[0]?.url ?? null,
    };
  });
  return { items, regularPrice: fromCents(regularCents) };
}

function toStorefrontProduct(row: ProductRow): StorefrontProduct {
  const inStock = row.stock > 0;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: Number(row.price.toString()),
    sku: row.sku,
    inStock,
    maxQuantity: Math.min(row.stock, MAX_LINE_QUANTITY),
    lowStockCount: inStock && row.stock <= env.LOW_STOCK_THRESHOLD ? row.stock : null,
    images: row.images,
    category: row.category,
    optionName: row.variants.length > 0 ? row.optionName : null,
    option2Name: row.variants.length > 0 ? row.option2Name : null,
    swatches: row.variants.length > 0 ? readSwatches(row.swatches) : {},
    variants: row.variants.map((v) => ({
      id: v.id,
      label: v.label,
      label2: v.label2,
      price: Number((v.price ?? row.price).toString()),
      inStock: v.stock > 0,
      maxQuantity: Math.min(v.stock, MAX_LINE_QUANTITY),
    })),
    pack: toStorefrontPack(row),
  };
}

const ORDER_BY: Record<StorefrontProductQuery['sort'], Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'asc' }],
  'price-asc': [{ price: 'asc' }, { id: 'asc' }],
  'price-desc': [{ price: 'desc' }, { id: 'asc' }],
  name: [{ name: 'asc' }, { id: 'asc' }],
};

export async function listProducts(
  storeId: string,
  query: StorefrontProductQuery,
): Promise<Paginated<StorefrontProduct>> {
  const search = query.q?.trim();
  const where: Prisma.ProductWhereInput = {
    storeId,
    status: 'ACTIVE',
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.inStock ? { stock: { gt: 0 } } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: ORDER_BY[query.sort],
      ...toSkipTake(query.page, query.pageSize),
    }),
    prisma.product.count({ where }),
  ]);
  return paginated(rows.map(toStorefrontProduct), query.page, query.pageSize, total);
}

export async function getProduct(
  storeId: string,
  productSlug: string,
): Promise<StorefrontProductDetail> {
  const row = await prisma.product.findFirst({
    where: { storeId, slug: productSlug, status: 'ACTIVE' },
    include: productInclude,
  });
  if (!row) throw HttpError.notFound('Product not found');

  const related = await prisma.product.findMany({
    where: {
      storeId,
      status: 'ACTIVE',
      id: { not: row.id },
      ...(row.categoryId ? { categoryId: row.categoryId } : {}),
    },
    include: productInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 4,
  });

  const inPacks = row.isPack
    ? []
    : await prisma.product.findMany({
        where: {
          storeId,
          status: 'ACTIVE',
          isPack: true,
          packItems: { some: { productId: row.id } },
        },
        include: productInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 4,
      });

  return {
    ...toStorefrontProduct(row),
    related: related.map(toStorefrontProduct),
    inPacks: inPacks.map(toStorefrontProduct),
  };
}

/** Categories that have at least one active product. */
export async function listCategories(storeId: string): Promise<StorefrontCategory[]> {
  const rows = await prisma.category.findMany({
    where: { storeId, products: { some: { status: 'ACTIVE' } } },
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { products: { where: { status: 'ACTIVE' } } } },
      products: {
        where: { status: 'ACTIVE', images: { some: {} } },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } } },
      },
    },
  });
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    productCount: c._count.products,
    imageUrl: c.products[0]?.images[0]?.url ?? null,
  }));
}

/* Cart and checkout */

interface MergedItem {
  productId: string;
  variantId: string | null;
  quantity: number;
}

/** Adds up quantities of the same product (and the same choice) sent on several lines. */
function mergeItems(items: CartQuoteInput['items']): MergedItem[] {
  const merged = new Map<string, MergedItem>();
  for (const item of items) {
    const key = `${item.productId}:${item.variantId ?? ''}`;
    const line = merged.get(key) ?? { ...item, quantity: 0 };
    line.quantity = Math.min(MAX_LINE_QUANTITY, line.quantity + item.quantity);
    merged.set(key, line);
  }
  return [...merged.values()];
}

interface PricedLine extends CartQuoteLine {
  sku: string | null;
  unitCents: number;
  /** For a pack: the products one pack takes from stock. */
  pack: (PackContent & { name: string; variantLabel: string | null })[] | null;
}

async function priceItems(
  storeId: string,
  items: CartQuoteInput['items'],
  db: Prisma.TransactionClient = prisma,
): Promise<PricedLine[]> {
  const merged = mergeItems(items);
  const products = await db.product.findMany({
    where: { storeId, id: { in: [...new Set(merged.map((m) => m.productId))] } },
    include: {
      images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
      variants: true,
      packItems: {
        orderBy: { position: 'asc' },
        include: {
          product: { select: { name: true, stock: true, optionName: true, option2Name: true } },
          variant: true,
        },
      },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: PricedLine[] = [];
  for (const { productId, variantId: requestedVariant, quantity: requested } of merged) {
    const product = byId.get(productId);
    // Deleted products vanish from the cart quietly; drafts show as unavailable.
    if (!product) continue;
    // A product with choices is bought as one of them: a missing or removed
    // choice makes the line unavailable. Without choices, a choice is ignored.
    const hasChoices = product.variants.length > 0;
    const variant = hasChoices
      ? (product.variants.find((v) => v.id === requestedVariant) ?? null)
      : null;
    const unitCents = toCents(variant?.price ?? product.price);
    // A pack's stock is worked out live from its products.
    const pack = product.isPack
      ? product.packItems.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          name: item.product.name,
          variantLabel: item.variant ? variantLabel(item.product, item.variant) : null,
          stock: item.variant ? item.variant.stock : item.product.stock,
        }))
      : null;
    const stock = pack ? packStock(pack) : hasChoices ? (variant?.stock ?? 0) : product.stock;
    const maxQuantity = Math.min(stock, MAX_LINE_QUANTITY);
    const unavailable =
      product.status !== 'ACTIVE' || stock <= 0 || (hasChoices && variant === null);
    const quantity = unavailable ? requested : Math.min(requested, maxQuantity);
    lines.push({
      productId,
      variantId: variant?.id ?? (hasChoices ? requestedVariant : null),
      variantLabel: pack
        ? packContentsLabel(pack)
        : variant
          ? variantLabel(product, variant)
          : null,
      pack: pack?.map(({ stock: _stock, ...content }) => content) ?? null,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      imageUrl: product.images[0]?.url ?? null,
      unitPrice: fromCents(unitCents),
      unitCents,
      quantity,
      maxQuantity: unavailable ? 0 : maxQuantity,
      lineTotal: unavailable ? 0 : fromCents(unitCents * quantity),
      status: unavailable ? 'unavailable' : requested > maxQuantity ? 'insufficient_stock' : 'ok',
    });
  }
  return lines;
}

interface ResolvedShipping {
  id: string | null;
  /** Saved on the order, in the store language. */
  name: string;
  cents: number;
}

/** The price of delivering to a wilaya, or null when the store does not deliver there that way. */
function wilayaShipping(store: Store, delivery: WilayaDeliveryInput): ResolvedShipping | null {
  const wilaya = getWilaya(delivery.wilaya);
  if (!wilaya) return null;
  const settings = parseStoreSettings(store.settings, store.language, store.name);
  const rate = getWilayaRates(settings.wilayaDelivery).find((r) => r.code === wilaya.code);
  const price = delivery.type === 'HOME' ? rate?.home : rate?.office;
  if (price === null || price === undefined) return null;
  const { checkout } = getMessages(store.language);
  return {
    id: null,
    name: delivery.type === 'HOME' ? checkout.deliveryHome : checkout.deliveryOffice,
    cents: Math.round(price * 100),
  };
}

async function methodShipping(
  store: Store,
  id: string | undefined,
): Promise<ResolvedShipping | null> {
  if (!id) return null;
  const method = await prisma.shippingMethod.findFirst({
    where: { id, storeId: store.id, isActive: true },
  });
  return method ? { id: method.id, name: method.name, cents: toCents(method.price) } : null;
}

export async function quoteCart(store: Store, input: CartQuoteInput): Promise<CartQuote> {
  const wilayaStore = usesWilayaDelivery(store.currency);
  const [lines, shipping] = await Promise.all([
    priceItems(store.id, input.items),
    wilayaStore
      ? input.delivery
        ? wilayaShipping(store, input.delivery)
        : null
      : methodShipping(store, input.shippingMethodId),
  ]);
  const subtotalCents = lines
    .filter((l) => l.status !== 'unavailable')
    .reduce((sum, l) => sum + l.unitCents * l.quantity, 0);
  const shippingCents = shipping?.cents ?? 0;

  return {
    lines: lines.map(({ sku: _sku, unitCents: _unitCents, ...line }) => line),
    subtotal: fromCents(subtotalCents),
    shipping: shipping
      ? { id: shipping.id, name: shipping.name, price: fromCents(shipping.cents) }
      : null,
    total: fromCents(subtotalCents + shippingCents),
    ready: lines.length > 0 && lines.every((l) => l.status === 'ok'),
  };
}

/**
 * Places an order. Everything happens in one transaction: prices are read from
 * the database, stock is reserved with a conditional update (so two buyers can
 * never take the last item twice), and the store's order counter issues the
 * order number.
 */
export async function placeOrder(store: Store, input: CheckoutInput): Promise<PlacedOrder> {
  const settings = parseStoreSettings(store.settings, store.language, store.name);
  const card = input.paymentMethod === 'CARD';
  if (card ? !isCardAvailable(store) : !settings.payments.cashOnDelivery) {
    throw HttpError.badRequest('This payment method is not available in this store', {
      paymentMethod: ['Choose another payment method'],
    });
  }

  // DZD stores deliver per wilaya; every other store uses its shipping methods.
  const wilayaStore = usesWilayaDelivery(store.currency);
  if (wilayaStore !== (input.mode === 'wilaya')) {
    throw HttpError.badRequest(
      wilayaStore
        ? 'This store delivers per wilaya: send mode "wilaya"'
        : 'This store uses shipping methods: send mode "standard"',
    );
  }

  let shipping: ResolvedShipping | null;
  let customer: { name: string; email: string | null; phone: string };
  let shippingAddress: OrderAddress;

  if (input.mode === 'wilaya') {
    shipping = wilayaShipping(store, input.delivery);
    if (!shipping) {
      throw HttpError.badRequest('Delivery is not available to this wilaya', {
        'delivery.type': ['Not available in this wilaya'],
      });
    }
    const wilaya = getWilaya(input.delivery.wilaya)!;
    customer = {
      name: `${input.customer.firstName} ${input.customer.lastName}`,
      email: null,
      phone: input.customer.phone,
    };
    shippingAddress = {
      wilaya: wilayaLabel(wilaya, store.language),
      country: store.language === 'ar' ? 'الجزائر' : 'Algeria',
    };
  } else {
    shipping = await methodShipping(store, input.shippingMethodId);
    if (!shipping) {
      throw HttpError.badRequest('Choose a shipping method', {
        shippingMethodId: ['Choose a shipping method'],
      });
    }
    const { address } = input;
    // Checkout does not ask for an email: orders are confirmed by phone.
    customer = { ...input.customer, email: null };
    shippingAddress = {
      line1: address.line1,
      city: address.city,
      postalCode: address.postalCode,
    };
  }
  const shippingCents = shipping.cents;
  const shippingName = shipping.name;

  const placed = await prisma.$transaction(async (tx) => {
    const lines = await priceItems(store.id, input.items, tx);
    if (lines.length === 0 || lines.some((l) => l.status !== 'ok')) {
      throw new HttpError(
        409,
        'Some items in your cart changed. Review your cart and try again.',
        'CART_CHANGED',
      );
    }

    const cartChanged = () =>
      new HttpError(
        409,
        'Some items in your cart changed. Review your cart and try again.',
        'CART_CHANGED',
      );
    const touched = new Set<string>();
    for (const line of lines) {
      // A pack takes each of its products from stock; its own stock is
      // worked out again from theirs below.
      if (line.pack) {
        for (const content of line.pack) {
          const quantity = content.quantity * line.quantity;
          touched.add(content.productId);
          if (content.variantId) {
            const variantReserved = await tx.productVariant.updateMany({
              where: {
                id: content.variantId,
                productId: content.productId,
                stock: { gte: quantity },
              },
              data: { stock: { decrement: quantity } },
            });
            if (variantReserved.count === 0) throw cartChanged();
          }
          const reserved = await tx.product.updateMany({
            where: { id: content.productId, storeId: store.id, stock: { gte: quantity } },
            data: { stock: { decrement: quantity } },
          });
          if (reserved.count === 0) throw cartChanged();
        }
        continue;
      }
      touched.add(line.productId);
      // A chosen size or volume has its own stock, reserved first; the
      // product's stock (the total of its choices) follows.
      if (line.variantId) {
        const variantReserved = await tx.productVariant.updateMany({
          where: { id: line.variantId, productId: line.productId, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });
        if (variantReserved.count === 0) throw cartChanged();
      }
      const reserved = await tx.product.updateMany({
        where: {
          id: line.productId,
          storeId: store.id,
          status: 'ACTIVE',
          stock: { gte: line.quantity },
        },
        data: { stock: { decrement: line.quantity } },
      });
      if (reserved.count === 0) throw cartChanged();
    }
    await syncPackStock(tx, { productIds: [...touched] });

    const { orderCounter } = await tx.store.update({
      where: { id: store.id },
      data: { orderCounter: { increment: 1 } },
      select: { orderCounter: true },
    });

    const subtotalCents = lines.reduce((sum, l) => sum + l.unitCents * l.quantity, 0);

    const order = await tx.order.create({
      data: {
        storeId: store.id,
        orderNumber: orderCounter,
        currency: store.currency,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        shippingAddress: { ...shippingAddress },
        shippingMethodName: shippingName,
        shippingCost: fromCents(shippingCents).toFixed(2),
        paymentMethod: input.paymentMethod,
        subtotal: fromCents(subtotalCents).toFixed(2),
        total: fromCents(subtotalCents + shippingCents).toFixed(2),
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            productName: l.name,
            variantId: l.variantId,
            variantLabel: l.variantLabel,
            ...(l.pack
              ? {
                  packContents: l.pack.map((c) => ({
                    productId: c.productId,
                    variantId: c.variantId,
                    quantity: c.quantity,
                  })),
                }
              : {}),
            sku: l.sku,
            unitPrice: fromCents(l.unitCents).toFixed(2),
            quantity: l.quantity,
            lineTotal: fromCents(l.unitCents * l.quantity).toFixed(2),
          })),
        },
      },
      select: { id: true, orderNumber: true, accessToken: true },
    });

    return order;
  });

  let paymentUrl: string | null = null;
  if (card) {
    try {
      paymentUrl = await startCheckout(store, placed.id, input.returnVia);
    } catch (err) {
      // Without a payment page the order cannot be paid: undo it and give the stock back.
      logger.error({ err, orderId: placed.id }, 'Could not open a Stripe payment page');
      await prisma.$transaction((tx) => releaseUnpaidOrder(placed.id, tx));
      throw new HttpError(
        502,
        'Card payment is not available right now. Try again or choose another payment method.',
        'PAYMENT_UNAVAILABLE',
      );
    }
  }
  // Card orders go to the owner's Google Sheet once paid (see payments.service).
  if (!card) queueStoreExport(store.id);
  return { orderNumber: placed.orderNumber, token: placed.accessToken, paymentUrl };
}

/** The open payment page of a card order still waiting for payment. */
export async function resumePayment(storeId: string, token: string): Promise<string> {
  const order = await prisma.order.findFirst({
    where: { storeId, accessToken: token },
    select: { id: true },
  });
  if (!order) throw HttpError.notFound('Order not found');
  await syncOrderPayments(order.id);
  const url = await openCheckoutUrl(order.id);
  if (!url) {
    throw new HttpError(409, 'This order can no longer be paid online', 'PAYMENT_CLOSED');
  }
  return url;
}

export async function getOrderConfirmation(
  storeId: string,
  token: string,
): Promise<OrderConfirmation> {
  const found = await prisma.order.findFirst({
    where: { storeId, accessToken: token },
    select: { id: true, paymentMethod: true, status: true },
  });
  if (!found) throw HttpError.notFound('Order not found');
  // A shopper back from Stripe sees the result right away, even before the webhook arrives.
  if (found.paymentMethod === 'CARD' && found.status === 'PENDING') {
    await syncOrderPayments(found.id);
  }
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: found.id },
    include: {
      items: { orderBy: { id: 'asc' } },
      payments: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });
  const payment = order.payments[0];

  const address = order.shippingAddress as unknown as OrderAddress;
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    currency: order.currency,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    shippingAddress: address,
    shippingMethodName: order.shippingMethodName,
    paymentMethod: order.paymentMethod,
    payment: payment ? { status: payment.status, amount: Number(payment.amount.toString()) } : null,
    canPay: order.paymentMethod === 'CARD' && (await openCheckoutUrl(order.id)) !== null,
    items: order.items.map((i) => ({
      productId: i.productId,
      name: i.productName,
      variantLabel: i.variantLabel,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice.toString()),
      lineTotal: Number(i.lineTotal.toString()),
    })),
    subtotal: Number(order.subtotal.toString()),
    shippingCost: Number(order.shippingCost.toString()),
    total: Number(order.total.toString()),
  };
}

/** Every page a search engine may index: active products and categories that have some. */
export async function getSitemap(store: Store): Promise<StorefrontSitemap> {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { storeId: store.id, status: 'ACTIVE' },
      orderBy: { updatedAt: 'desc' },
      take: 5000,
      select: { slug: true, updatedAt: true },
    }),
    prisma.category.findMany({
      where: { storeId: store.id, products: { some: { status: 'ACTIVE' } } },
      orderBy: { name: 'asc' },
      select: { slug: true },
    }),
  ]);
  return {
    products: products.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt.toISOString() })),
    categories,
    updatedAt: store.updatedAt.toISOString(),
  };
}
