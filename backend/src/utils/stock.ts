import { packStock } from '@multistore/shared';
import type { Prisma } from '../generated/prisma/client.js';

/** What a pack held when it was ordered (order_items.pack_contents). */
export interface PackContent {
  productId: string;
  variantId: string | null;
  /** How many of this product one pack holds. */
  quantity: number;
}

/** Reads order_items.pack_contents, ignoring anything malformed. */
export function readPackContents(value: unknown): PackContent[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== 'object') return [];
    const { productId, variantId, quantity } = entry as Record<string, unknown>;
    if (typeof productId !== 'string' || typeof quantity !== 'number') return [];
    return [{ productId, variantId: typeof variantId === 'string' ? variantId : null, quantity }];
  });
}

/**
 * Packs have no stock of their own: it is how many full sets their products
 * make. It is stored on the pack, so the catalog can filter and sort by it,
 * and refreshed here whenever a product's stock or a pack's contents change.
 * Pass the packs to refresh, or the products whose packs must be refreshed.
 */
export async function syncPackStock(
  db: Prisma.TransactionClient,
  which: { packIds?: string[]; productIds?: string[] },
): Promise<void> {
  const or: Prisma.ProductWhereInput[] = [];
  if (which.packIds?.length) or.push({ id: { in: which.packIds } });
  if (which.productIds?.length) {
    or.push({ packItems: { some: { productId: { in: which.productIds } } } });
  }
  if (or.length === 0) return;
  const packs = await db.product.findMany({
    where: { isPack: true, OR: or },
    select: {
      id: true,
      stock: true,
      packItems: {
        select: {
          quantity: true,
          product: { select: { stock: true } },
          variant: { select: { stock: true } },
        },
      },
    },
  });
  for (const pack of packs) {
    const stock = packStock(
      pack.packItems.map((item) => ({
        quantity: item.quantity,
        stock: item.variant ? item.variant.stock : item.product.stock,
      })),
    );
    if (stock !== pack.stock) {
      await db.product.updateMany({ where: { id: pack.id }, data: { stock } });
    }
  }
}

/**
 * Puts the items of a cancelled order back in stock: the product's stock and,
 * for a chosen size or volume, that choice's stock too. A pack gives back
 * each of its products. Deleted products and choices are skipped.
 */
export async function returnStock(
  db: Prisma.TransactionClient,
  items: {
    productId: string | null;
    variantId: string | null;
    quantity: number;
    packContents?: unknown;
  }[],
): Promise<void> {
  const touched = new Set<string>();
  const give = async (productId: string, variantId: string | null, quantity: number) => {
    touched.add(productId);
    await db.product.updateMany({
      where: { id: productId, isPack: false },
      data: { stock: { increment: quantity } },
    });
    if (variantId) {
      await db.productVariant.updateMany({
        where: { id: variantId, productId },
        data: { stock: { increment: quantity } },
      });
    }
  };
  for (const item of items) {
    const contents = readPackContents(item.packContents);
    if (contents) {
      for (const content of contents) {
        await give(content.productId, content.variantId, content.quantity * item.quantity);
      }
      if (item.productId) touched.add(item.productId);
      continue;
    }
    if (!item.productId) continue;
    await give(item.productId, item.variantId, item.quantity);
  }
  await syncPackStock(db, { productIds: [...touched], packIds: [...touched] });
}
