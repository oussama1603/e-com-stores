import type { Prisma } from '../generated/prisma/client.js';

/** "Size: XL": how an order line names the chosen choice. */
export function variantLabelOf(optionName: string | null, label: string): string {
  return optionName ? `${optionName}: ${label}` : label;
}

/**
 * Puts the items of a cancelled order back in stock: the product's stock and,
 * for a chosen size or volume, that choice's stock too. Deleted products and
 * choices are skipped.
 */
export async function returnStock(
  db: Prisma.TransactionClient,
  items: { productId: string | null; variantId: string | null; quantity: number }[],
): Promise<void> {
  for (const item of items) {
    if (!item.productId) continue;
    await db.product.updateMany({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
    if (item.variantId) {
      await db.productVariant.updateMany({
        where: { id: item.variantId, productId: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
  }
}
