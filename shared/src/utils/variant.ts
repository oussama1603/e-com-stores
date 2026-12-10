/**
 * How a chosen combination is written on carts and orders:
 * "Size: M", or "Size: M · Color: Red" for two options.
 */
export function variantLabel(
  product: { optionName: string | null; option2Name?: string | null },
  variant: { label: string; label2?: string | null },
): string {
  const part = (name: string | null | undefined, value: string) =>
    name ? `${name}: ${value}` : value;
  const first = part(product.optionName, variant.label);
  return variant.label2 ? `${first} · ${part(product.option2Name, variant.label2)}` : first;
}
