/**
 * Packs: several products of a store sold together for one price.
 */

/**
 * How many packs can be made from the stock of their products: the smallest
 * number of full sets. A pack of 2 x Naxos with 5 Naxos left makes 2.
 */
export function packStock(items: { stock: number; quantity: number }[]): number {
  if (items.length === 0) return 0;
  return Math.max(
    0,
    Math.min(...items.map((item) => Math.floor(Math.max(item.stock, 0) / item.quantity))),
  );
}

/**
 * What is in a pack, as one line for orders, invoices and sheets:
 * "Hugo Boss (Volume: 10 ml) ×1 · Naxos (Volume: 10 ml) ×2".
 */
export function packContentsLabel(
  items: { name: string; variantLabel: string | null; quantity: number }[],
): string {
  return items
    .map(
      (item) =>
        `${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ''} ×${item.quantity}`,
    )
    .join(' · ');
}
