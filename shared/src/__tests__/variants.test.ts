import { describe, expect, it } from 'vitest';
import { cartItemSchema, displayPrice, productInputSchema } from '../index.js';

const base = { name: 'Oud perfume', price: 23000, stock: 0 };

describe('product choices', () => {
  it('sets the stock to the total of the choices', () => {
    const product = productInputSchema.parse({
      ...base,
      stock: 99,
      optionName: 'Volume',
      variants: [
        { label: 'Bottle', price: null, stock: 5 },
        { label: '10 ml', price: 3000, stock: 20 },
      ],
    });
    expect(product.stock).toBe(25);
    expect(product.variants[0]?.price).toBeNull();
  });

  it('needs an option name and different choice names', () => {
    const result = productInputSchema.safeParse({
      ...base,
      variants: [
        { label: 'M', stock: 1 },
        { label: 'm', stock: 2 },
      ],
    });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((i) => i.path.join('.'));
    expect(paths).toContain('optionName');
    expect(paths).toContain('variants.1.label');
  });

  it('drops the option name when there are no choices', () => {
    const product = productInputSchema.parse({ ...base, stock: 4, optionName: 'Size' });
    expect(product.optionName).toBeNull();
    expect(product.stock).toBe(4);
  });

  it('accepts cart lines with and without a choice', () => {
    expect(
      cartItemSchema.parse({ productId: 'cmxh9rfsy000038toxlutlem9', quantity: 1 }),
    ).toMatchObject({ variantId: null });
  });

  it('shows "from" only when the choices cost different amounts', () => {
    expect(displayPrice({ price: 23000, variants: [] })).toEqual({ amount: 23000, from: false });
    expect(displayPrice({ price: 23000, variants: [{ price: 23000 }, { price: 3000 }] })).toEqual({
      amount: 3000,
      from: true,
    });
    expect(displayPrice({ price: 50, variants: [{ price: 50 }, { price: 50 }] })).toEqual({
      amount: 50,
      from: false,
    });
  });
});
