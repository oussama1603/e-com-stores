/**
 * The price a product card shows: its own price, or for a product whose
 * choices cost different amounts, the lowest of them with `from` set
 * ("From 3,000 DZD").
 */
export function displayPrice(product: { price: number; variants: { price: number }[] }): {
  amount: number;
  from: boolean;
} {
  if (product.variants.length === 0) return { amount: product.price, from: false };
  const prices = product.variants.map((v) => v.price);
  const lowest = Math.min(...prices);
  return { amount: lowest, from: prices.some((p) => p !== lowest) };
}
