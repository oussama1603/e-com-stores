import { describe, expect, it } from 'vitest';
import { productInputSchema } from '../schemas/product.js';
import { packContentsLabel, packStock } from '../utils/pack.js';

const id = (n: number) => `cmxpack0000000000000000${n}`;
const base = { name: 'Discovery pack', price: 55, stock: 0, isPack: true };

describe('packs', () => {
  it('makes as many packs as the scarcest product allows', () => {
    expect(
      packStock([
        { stock: 10, quantity: 1 },
        { stock: 4, quantity: 1 },
      ]),
    ).toBe(4);
    expect(packStock([{ stock: 5, quantity: 2 }])).toBe(2);
    expect(
      packStock([
        { stock: 0, quantity: 1 },
        { stock: 9, quantity: 1 },
      ]),
    ).toBe(0);
    expect(packStock([])).toBe(0);
  });

  it('describes the contents on one line', () => {
    expect(
      packContentsLabel([
        { name: 'Hugo Boss', variantLabel: 'Volume: 10 ml', quantity: 1 },
        { name: 'Naxos', variantLabel: null, quantity: 2 },
      ]),
    ).toBe('Hugo Boss (Volume: 10 ml) ×1 · Naxos ×2');
  });

  it('needs at least 2 items, no repeats and no options', () => {
    const one = productInputSchema.safeParse({
      ...base,
      packItems: [{ productId: id(1), quantity: 1 }],
    });
    expect(one.success).toBe(false);

    const twice = productInputSchema.safeParse({
      ...base,
      packItems: [
        { productId: id(1), variantId: id(2), quantity: 1 },
        { productId: id(1), variantId: id(2), quantity: 1 },
      ],
    });
    expect(twice.success).toBe(false);

    const ok = productInputSchema.parse({
      ...base,
      stock: 99,
      packItems: [
        { productId: id(1), variantId: id(2), quantity: 1 },
        { productId: id(3), quantity: 1 },
      ],
    });
    expect(ok.stock).toBe(0);
    expect(ok.packItems[1]?.variantId).toBeNull();
  });

  it('drops pack contents from a normal product', () => {
    const parsed = productInputSchema.parse({
      name: 'Naxos',
      price: 20,
      stock: 3,
      packItems: [{ productId: id(1), quantity: 2 }],
    });
    expect(parsed.packItems).toEqual([]);
  });
});
