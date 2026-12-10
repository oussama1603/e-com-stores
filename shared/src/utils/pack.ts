/**
 * Packs: several products of a store sold together for one price.
 */

/**
 * What is in a pack, as one line for orders, invoices and sheets:
 * "Hugo Boss (10 ml) ×1 · Naxos (10 ml) ×2".
 */
export function packContentsLabel(
  items: { name: string; size: string | null; quantity: number }[],
): string {
  return items
    .map((item) => `${item.name}${item.size ? ` (${item.size})` : ''} ×${item.quantity}`)
    .join(' · ');
}
