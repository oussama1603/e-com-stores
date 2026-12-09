import {
  isLanguageCode,
  type CreateStoreInput,
  type LanguageCode,
  type Paginated,
  type StoreListQuery,
  type StoreSummary,
  type UpdateStoreInput,
} from '@multistore/shared';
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

export async function getStoreSummary(storeId: string): Promise<StoreSummary> {
  const store = await prisma.store.findUniqueOrThrow({
    where: { id: storeId },
    include: summaryInclude,
  });
  return toSummary(store);
}

async function isSlugTaken(slug: string): Promise<boolean> {
  return (await prisma.store.count({ where: { slug } })) > 0;
}

export async function createStore(ownerId: string, input: CreateStoreInput): Promise<StoreSummary> {
  // Names with no Latin letters (Arabic, Hebrew, ...) slugify to nothing: give them
  // "store-<random>" instead of a bare "store".
  const fromName = slugify(input.name, '');
  const base = fromName || `store-${randomSuffix()}`;

  // The unique index is the real guarantee; retry once if two requests race for a slug.
  for (let attempt = 0; ; attempt++) {
    const slug = await uniqueSlug(base, isSlugTaken);
    try {
      const store = await prisma.store.create({
        data: { ownerId, name: input.name, language: input.language, slug },
        include: summaryInclude,
      });
      return toSummary(store);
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
