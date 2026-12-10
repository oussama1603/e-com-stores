import { describe, expect, it } from 'vitest';
import { productInputSchema } from '../schemas/product.js';
import { packContentsLabel } from '../utils/pack.js';

const id = (n: number) => `cmxpack0000000000000000${n}`;
const base = { name: 'Discovery pack', price: 55, stock: 6, isPack: true };

describe('packs', () => {
  it('describes the contents on one line', () => {
    expect(
      packContentsLabel([
        { name: 'Hugo Boss', size: '10 ml', quantity: 1 },
        { name: 'Naxos', size: null, quantity: 2 },
      ]),
    ).toBe('Hugo Boss (10 ml) ×1 · Naxos ×2');
  });

  it('needs at least 2 items and no repeats', () => {
    const one = productInputSchema.safeParse({
      ...base,
      packItems: [{ productId: id(1), size: '10 ml', quantity: 1 }],
    });
    expect(one.success).toBe(false);

    const twice = productInputSchema.safeParse({
      ...base,
      packItems: [
        { productId: id(1), size: '10 ml', quantity: 1 },
        { productId: id(1), size: '10 ML', quantity: 1 },
      ],
    });
    expect(twice.success).toBe(false);

    // The same perfume in two sizes is fine.
    const sizes = productInputSchema.safeParse({
      ...base,
      packItems: [
        { productId: id(1), size: '10 ml', quantity: 1 },
        { productId: id(1), size: '30 ml', quantity: 1 },
      ],
    });
    expect(sizes.success).toBe(true);
  });

  it('keeps the pack price and stock the owner set', () => {
    const ok = productInputSchema.parse({
      ...base,
      packItems: [
        { productId: id(1), size: ' 10 ml ', quantity: 1 },
        { productId: id(3), size: '', quantity: 1 },
      ],
    });
    expect(ok.stock).toBe(6);
    expect(ok.price).toBe(55);
    expect(ok.packItems.map((i) => i.size)).toEqual(['10 ml', null]);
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
