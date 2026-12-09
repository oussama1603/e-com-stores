import {
  createStoreBlueprint,
  isLanguageCode,
  isReservedSubdomain,
  parseStoreSettings,
  parseStoreTheme,
  toWilayaOverrides,
  usesWilayaDelivery,
  type CreateStoreInput,
  type LanguageCode,
  type Paginated,
  type ShippingMethod,
  type StoreDetail,
  type StoreListQuery,
  type StoreSummary,
  type UpdateStoreInput,
} from '@multistore/shared';
import { prepareSheet, toOrderSheetInfo } from '../order-sheets/order-sheets.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { storage } from '../../storage/index.js';
import { paginated, toSkipTake } from '../../utils/pagination.js';
import { randomSuffix, slugify, uniqueSlug } from '../../utils/slug.js';

const summaryInclude = {
  _count: { select: { products: true, orders: true } },
} satisfies Prisma.StoreInclude;

type StoreWithCounts = Prisma.StoreGetPayload<{ include: typeof summaryInclude }>;

function toSummary(store: StoreWithCounts): StoreSummary {
  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    subdomain: store.subdomain,
    // Stored as text; anything unexpected falls back to English rather than breaking the UI.
    language: (isLanguageCode(store.language) ? store.language : 'en') as LanguageCode,
    currency: store.currency,
    status: store.status,
    productCount: store._count.products,
    orderCount: store._count.orders,
    createdAt: store.createdAt.toISOString(),
    updatedAt: store.updatedAt.toISOString(),
  };
}

const detailInclude = {
  ...summaryInclude,
  shippingMethods: { orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] },
  orderSheet: true,
} satisfies Prisma.StoreInclude;

type StoreWithDetail = Prisma.StoreGetPayload<{ include: typeof detailInclude }>;

function toShippingMethod(row: StoreWithDetail['shippingMethods'][number]): ShippingMethod {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price.toString()),
    minDays: row.minDays,
    maxDays: row.maxDays,
    isActive: row.isActive,
    position: row.position,
  };
}

function toDetail(store: StoreWithDetail): StoreDetail {
  return {
    ...toSummary(store),
    customDomain: store.customDomain,
    logoUrl: store.logoUrl,
    theme: parseStoreTheme(store.theme),
    hasThemeDraft: store.themeDraft !== null,
    settings: parseStoreSettings(store.settings, store.language, store.name),
    shippingMethods: store.shippingMethods.map(toShippingMethod),
    orderSheet: store.orderSheet ? toOrderSheetInfo(store.orderSheet) : null,
  };
}

export async function listStores(
  ownerId: string,
  query: StoreListQuery,
): Promise<Paginated<StoreSummary>> {
  const search = query.search?.trim();
  const where: Prisma.StoreWhereInput = {
    ownerId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.language ? { language: query.language } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { slug: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.store.findMany({
      where,
      include: summaryInclude,
      // Secondary key keeps the order stable between pages.
      orderBy: [{ [query.sortBy]: query.sortOrder }, { id: 'asc' }],
      ...toSkipTake(query.page, query.pageSize),
    }),
    prisma.store.count({ where }),
  ]);

  return paginated(rows.map(toSummary), query.page, query.pageSize, total);
}

export async function getStoreDetail(storeId: string): Promise<StoreDetail> {
  const store = await prisma.store.findUniqueOrThrow({
    where: { id: storeId },
    include: detailInclude,
  });
  return toDetail(store);
}

/**
 * A new store's slug doubles as its subdomain, so a candidate must be free as
 * both and must not be a label the platform keeps for itself.
 */
async function isAddressTaken(candidate: string): Promise<boolean> {
  if (isReservedSubdomain(candidate)) return true;
  const count = await prisma.store.count({
    where: { OR: [{ slug: candidate }, { subdomain: candidate }] },
  });
  return count > 0;
}

/** The address a store name starts from, before checking that it is free. */
function addressBase(name: string): string {
  // Names with no Latin letters (such as Arabic) slugify to nothing: give them
  // "store-<random>" instead of a bare "store".
  const fromName = slugify(name, '');
  if (!fromName) return `store-${randomSuffix()}`;
  // A subdomain needs at least 3 characters.
  return fromName.length < 3 ? `${fromName}-store` : fromName;
}

/**
 * The instant store builder: creates the store together with everything a
 * working shop needs (theme, settings and footer pages in its language,
 * shipping methods in its currency) in one transaction. The currency is the
 * one chosen in the form, or the language's default.
 */
export async function createStore(ownerId: string, input: CreateStoreInput): Promise<StoreDetail> {
  const base = addressBase(input.name);
  const blueprint = createStoreBlueprint(input.name, input.language, input.currency);
  // Checked before the store exists, so a sharing mistake is shown on the form.
  const sheet = input.orderSheetUrl
    ? await prepareSheet(input.orderSheetUrl, input.language, 'orderSheetUrl')
    : null;

  // The unique indexes are the real guarantee; retry once if two requests race for an address.
  for (let attempt = 0; ; attempt++) {
    const address = await uniqueSlug(base, isAddressTaken);
    try {
      const store = await prisma.store.create({
        data: {
          ownerId,
          name: input.name,
          language: input.language,
          slug: address,
          subdomain: address,
          currency: blueprint.currency,
          theme: blueprint.theme,
          // Algerian stores start with the prices from the owner's delivery price file.
          settings:
            usesWilayaDelivery(blueprint.currency) && input.wilayaRates
              ? { ...blueprint.settings, wilayaDelivery: toWilayaOverrides(input.wilayaRates) }
              : blueprint.settings,
          shippingMethods: { create: blueprint.shippingMethods },
          ...(sheet ? { orderSheet: { create: sheet } } : {}),
        },
        include: detailInclude,
      });
      return toDetail(store);
    } catch (error) {
      const isSlugConflict =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
      if (!isSlugConflict || attempt >= 1) throw error;
    }
  }
}

/** The slug is not changed on rename, so storefront links keep working. */
export async function updateStore(storeId: string, input: UpdateStoreInput): Promise<StoreSummary> {
  const store = await prisma.store.update({
    where: { id: storeId },
    data: input,
    include: summaryInclude,
  });
  return toSummary(store);
}

/**
 * Deletes the store. Categories, products, images and orders go with it through
 * the database cascades; uploaded image files are removed afterwards.
 */
export async function deleteStore(storeId: string): Promise<void> {
  const images = await prisma.productImage.findMany({
    where: { product: { storeId } },
    select: { storageKey: true },
  });

  await prisma.store.delete({ where: { id: storeId } });

  // File cleanup must not fail the request: the data is already gone.
  const results = await Promise.allSettled(images.map((img) => storage.delete(img.storageKey)));
  const failed = results.filter((r) => r.status === 'rejected').length;
  if (failed > 0) {
    logger.warn({ storeId, failed }, 'Some product images could not be deleted from storage');
  }
}
