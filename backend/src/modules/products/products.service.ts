import {
  variantLabel,
  type PackItem,
  type Paginated,
  type Product,
  type ProductInput,
  type ProductListQuery,
} from '@multistore/shared';
import { env } from '../../config/env.js';
import { type Prisma } from '../../generated/prisma/client.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { storage } from '../../storage/index.js';
import { HttpError } from '../../utils/http-error.js';
import { paginated, toSkipTake } from '../../utils/pagination.js';
import { syncPackStock } from '../../utils/stock.js';
import { slugify, uniqueSlug } from '../../utils/slug.js';
import { productImageFolder } from '../../utils/store-images.js';

const productInclude = {
  category: { select: { id: true, name: true } },
  images: { orderBy: { position: 'asc' } },
  variants: { orderBy: { position: 'asc' } },
  packItems: {
    orderBy: { position: 'asc' },
    include: {
      product: {
        select: {
          name: true,
          price: true,
          stock: true,
          optionName: true,
          option2Name: true,
          images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
        },
      },
      variant: true,
    },
  },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** The stored color dots, ignoring anything that is not a value-to-color map. */
export function readSwatches(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' && /^#[0-9a-f]{6}$/i.test(entry[1]),
    ),
  );
}

export function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    storeId: row.storeId,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: Number(row.price.toString()),
    stock: row.stock,
    isLowStock: row.stock <= env.LOW_STOCK_THRESHOLD,
    sku: row.sku,
    status: row.status,
    category: row.category,
    images: row.images.map((img) => ({
      id: img.id,
      url: img.url,
      storageKey: img.storageKey,
      position: img.position,
    })),
    optionName: row.variants.length > 0 ? row.optionName : null,
    option2Name: row.variants.length > 0 ? row.option2Name : null,
    swatches: readSwatches(row.swatches),
    variants: row.variants.map((v) => ({
      id: v.id,
      label: v.label,
      label2: v.label2,
      price: v.price === null ? null : Number(v.price.toString()),
      stock: v.stock,
      position: v.position,
    })),
    isPack: row.isPack,
    packItems: row.packItems.map((item): PackItem => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: item.quantity,
      name: item.product.name,
      variantLabel: item.variant ? variantLabel(item.product, item.variant) : null,
      unitPrice: Number((item.variant?.price ?? item.product.price).toString()),
      imageUrl: item.product.images[0]?.url ?? null,
      stock: item.variant ? item.variant.stock : item.product.stock,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listProducts(
  storeId: string,
  query: ProductListQuery,
): Promise<Paginated<Product>> {
  const search = query.search?.trim();
  const where: Prisma.ProductWhereInput = {
    storeId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.lowStock ? { stock: { lte: env.LOW_STOCK_THRESHOLD } } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { sku: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: [{ [query.sortBy]: query.sortOrder }, { id: 'asc' }],
      ...toSkipTake(query.page, query.pageSize),
    }),
    prisma.product.count({ where }),
  ]);

  return paginated(rows.map(toProduct), query.page, query.pageSize, total);
}

async function findProductRow(storeId: string, productId: string): Promise<ProductRow> {
  const row = await prisma.product.findFirst({
    where: { id: productId, storeId },
    include: productInclude,
  });
  if (!row) throw HttpError.notFound('Product not found');
  return row;
}

export async function getProduct(storeId: string, productId: string): Promise<Product> {
  return toProduct(await findProductRow(storeId, productId));
}

/** Checks the parts of the input that depend on the database and the store. */
async function assertValidReferences(
  storeId: string,
  input: ProductInput,
  excludeProductId?: string,
): Promise<void> {
  const skuOwner =
    input.sku &&
    (await prisma.product.findFirst({
      where: {
        storeId,
        sku: input.sku,
        ...(excludeProductId ? { NOT: { id: excludeProductId } } : {}),
      },
      select: { id: true },
    }));
  if (skuOwner) {
    throw HttpError.conflict('Another product in this store already uses this SKU', {
      sku: ['Another product in this store already uses this SKU'],
    });
  }

  if (input.categoryId) {
    const category = await prisma.category.count({ where: { id: input.categoryId, storeId } });
    if (!category) {
      throw HttpError.badRequest('The selected category does not exist', {
        categoryId: ['The selected category does not exist'],
      });
    }
  }

  if (input.isPack) await assertValidPackItems(storeId, input, excludeProductId);

  // Images must have been uploaded to this store's folder, so a product cannot
  // point at another store's files.
  const folder = `${productImageFolder(storeId)}/`;
  if (
    input.images.some((img) => !img.storageKey.startsWith(folder) || img.storageKey.includes('..'))
  ) {
    throw HttpError.badRequest('One of the images does not belong to this store', {
      images: ['One of the images does not belong to this store'],
    });
  }
}

/**
 * A pack holds other products of the same store, never a pack (or itself).
 * A product with choices is put in a pack as one of its choices.
 */
async function assertValidPackItems(
  storeId: string,
  input: ProductInput,
  packId?: string,
): Promise<void> {
  const products = await prisma.product.findMany({
    where: { storeId, id: { in: input.packItems.map((item) => item.productId) } },
    select: { id: true, isPack: true, variants: { select: { id: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const errors: Record<string, string[]> = {};
  input.packItems.forEach((item, index) => {
    const product = byId.get(item.productId);
    const field = `packItems.${index}.productId`;
    if (!product || product.id === packId) {
      errors[field] = ['This product is not in the store'];
    } else if (product.isPack) {
      errors[field] = ['A pack cannot hold another pack'];
    } else if (product.variants.length > 0) {
      if (!product.variants.some((v) => v.id === item.variantId)) {
        errors[`packItems.${index}.variantId`] = ['Choose which one goes in the pack'];
      }
    } else if (item.variantId) {
      errors[`packItems.${index}.variantId`] = ['This product has no choices'];
    }
  });
  if (Object.keys(errors).length > 0) {
    throw HttpError.badRequest('Check the products of the pack', errors);
  }
}

/** The packs that hold this product, or these of its choices; empty when none. */
async function packsHolding(productId: string, variantIds?: string[]): Promise<string[]> {
  const rows = await prisma.packItem.findMany({
    where: { productId, ...(variantIds ? { variantId: { in: variantIds } } : {}) },
    select: { pack: { select: { name: true } } },
  });
  return [...new Set(rows.map((r) => r.pack.name))];
}

const packList = (names: string[]) => names.map((n) => `"${n}"`).join(', ');

function packItemRows(input: ProductInput) {
  return input.packItems.map((item, position) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    position,
  }));
}

function variantRows(input: ProductInput) {
  return input.variants.map((v, position) => ({
    label: v.label,
    label2: v.label2,
    price: v.price,
    stock: v.stock,
    position,
  }));
}

function imageRows(input: ProductInput) {
  // The URL is derived from the key on the server; the client's URL is not trusted.
  return input.images.map((img, position) => ({
    storageKey: img.storageKey,
    url: storage.getUrl(img.storageKey),
    position,
  }));
}

async function deleteFiles(keys: string[], context: Record<string, unknown>): Promise<void> {
  const results = await Promise.allSettled(keys.map((key) => storage.delete(key)));
  const failed = results.filter((r) => r.status === 'rejected').length;
  if (failed > 0) logger.warn({ ...context, failed }, 'Some image files could not be deleted');
}

export async function createProduct(storeId: string, input: ProductInput): Promise<Product> {
  await assertValidReferences(storeId, input);

  const slug = await uniqueSlug(
    slugify(input.name, input.sku?.toLowerCase() ?? 'product'),
    async (s) => (await prisma.product.count({ where: { storeId, slug: s } })) > 0,
  );

  const row = await prisma.product.create({
    data: {
      storeId,
      name: input.name,
      slug,
      description: input.description,
      price: input.price,
      stock: input.stock,
      sku: input.sku,
      status: input.status,
      categoryId: input.categoryId,
      optionName: input.optionName,
      option2Name: input.option2Name,
      swatches: input.swatches,
      isPack: input.isPack,
      images: { create: imageRows(input) },
      variants: { create: variantRows(input) },
      packItems: { create: packItemRows(input) },
    },
    select: { id: true },
  });
  if (input.isPack) await syncPackStock(prisma, { packIds: [row.id] });
  return getProduct(storeId, row.id);
}

/**
 * Replaces the product's fields and image list. Image files that are no longer
 * referenced are deleted after the database update succeeds. The slug is kept,
 * so storefront links stay valid after a rename.
 */
export async function updateProduct(
  storeId: string,
  productId: string,
  input: ProductInput,
): Promise<Product> {
  const existing = await findProductRow(storeId, productId);
  await assertValidReferences(storeId, input, productId);

  const keptKeys = new Set(input.images.map((img) => img.storageKey));
  const removedKeys = existing.images
    .map((img) => img.storageKey)
    .filter((key) => !keptKeys.has(key));

  // Choices that already exist are updated in place (by id), so carts and
  // past orders keep pointing at them; the others are created or removed.
  const existingIds = new Set(existing.variants.map((v) => v.id));
  const rows = variantRows(input);
  const keptIds = new Set(
    input.variants.flatMap((v) => (v.id && existingIds.has(v.id) ? [v.id] : [])),
  );

  // Products and choices that are in a pack must stay what the pack sells.
  const removedVariants = existing.variants.filter((v) => !keptIds.has(v.id)).map((v) => v.id);
  if (removedVariants.length > 0) {
    const packs = await packsHolding(productId, removedVariants);
    if (packs.length > 0) {
      throw HttpError.conflict(
        `A choice you removed is in the pack ${packList(packs)}. Take it out of the pack first.`,
      );
    }
  }
  if (input.isPack && !existing.isPack) {
    const packs = await packsHolding(productId);
    if (packs.length > 0) {
      throw HttpError.conflict(
        `This product is in the pack ${packList(packs)}, so it cannot become a pack itself.`,
      );
    }
  }
  if (existing.variants.length === 0 && input.variants.length > 0) {
    const packs = await packsHolding(productId);
    if (packs.length > 0) {
      throw HttpError.conflict(
        `This product is in the pack ${packList(packs)}. Take it out of the pack before adding choices.`,
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.productImage.deleteMany({ where: { productId } });
    await tx.packItem.deleteMany({ where: { packId: productId } });
    await tx.productVariant.deleteMany({ where: { productId, id: { notIn: [...keptIds] } } });
    for (const [index, variant] of input.variants.entries()) {
      const data = rows[index]!;
      if (variant.id && keptIds.has(variant.id)) {
        await tx.productVariant.update({ where: { id: variant.id }, data });
      } else {
        await tx.productVariant.create({ data: { ...data, productId } });
      }
    }
    await tx.product.update({
      where: { id: productId },
      data: {
        name: input.name,
        description: input.description,
        price: input.price,
        stock: input.stock,
        sku: input.sku,
        status: input.status,
        categoryId: input.categoryId,
        optionName: input.optionName,
        option2Name: input.option2Name,
        swatches: input.swatches,
        isPack: input.isPack,
        images: { create: imageRows(input) },
        packItems: { create: packItemRows(input) },
      },
    });
    // The pack's own stock, or the stock of the packs this product is in.
    await syncPackStock(tx, { packIds: [productId], productIds: [productId] });
  });

  await deleteFiles(removedKeys, { productId });
  return getProduct(storeId, productId);
}

export async function deleteProduct(storeId: string, productId: string): Promise<void> {
  const existing = await findProductRow(storeId, productId);
  const packs = await packsHolding(productId);
  if (packs.length > 0) {
    throw HttpError.conflict(
      `This product is in the pack ${packList(packs)}. Take it out of the pack before deleting it.`,
    );
  }
  // Order items keep their snapshot; their product_id becomes NULL (ON DELETE SET NULL).
  await prisma.product.delete({ where: { id: existing.id } });
  await deleteFiles(
    existing.images.map((img) => img.storageKey),
    { productId },
  );
}
