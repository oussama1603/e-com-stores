import { describe, expect, it } from 'vitest';
import { checkoutSchema } from '../schemas/storefront.js';

const items = [{ productId: 'prod_1', quantity: 2 }];

const standard = {
  mode: 'standard',
  items,
  shippingMethodId: 'ship_1',
  paymentMethod: 'CASH_ON_DELIVERY',
  customer: { name: 'Jane Doe', phone: '+1 555 0100' },
  address: { line1: '1 Main Street', city: 'Springfield', postalCode: '12345' },
};

const wilaya = {
  mode: 'wilaya',
  items,
  paymentMethod: 'CASH_ON_DELIVERY',
  customer: { firstName: 'Amina', lastName: 'Benali', phone: '0555 12 34 56' },
  delivery: { wilaya: 16, type: 'HOME' },
};

describe('standard checkout', () => {
  it('accepts name, phone, address, city and postal code without an email', () => {
    const result = checkoutSchema.safeParse(standard);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ returnVia: 'path' });
  });

  it.each([
    ['customer', 'name'],
    ['customer', 'phone'],
    ['address', 'line1'],
    ['address', 'city'],
    ['address', 'postalCode'],
  ] as const)('requires %s.%s', (group, field) => {
    const input = structuredClone(standard);
    (input[group] as Record<string, string>)[field] = '   ';
    const result = checkoutSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([group, field]);
  });

  it('refuses an empty cart', () => {
    expect(checkoutSchema.safeParse({ ...standard, items: [] }).success).toBe(false);
  });
});

describe('wilaya checkout (Algeria)', () => {
  it('accepts an Algerian mobile number and strips its spaces', () => {
    const result = checkoutSchema.safeParse(wilaya);
    expect(result.success).toBe(true);
    if (result.data?.mode === 'wilaya') expect(result.data.customer.phone).toBe('0555123456');
  });

  it.each(['+213 555 12 34 56', '00213555123456', '021 12 34 56', '+213 31 12 34 56'])(
    'accepts %s',
    (phone) => {
      const input = { ...wilaya, customer: { ...wilaya.customer, phone } };
      expect(checkoutSchema.safeParse(input).success).toBe(true);
    },
  );

  it.each(['0855123456', '055512345', '0211234567', '+33612345678'])('refuses %s', (phone) => {
    const input = { ...wilaya, customer: { ...wilaya.customer, phone } };
    expect(checkoutSchema.safeParse(input).success).toBe(false);
  });

  it('only accepts wilayas 1 to 58', () => {
    for (const code of [0, 59]) {
      const input = { ...wilaya, delivery: { wilaya: code, type: 'HOME' } };
      expect(checkoutSchema.safeParse(input).success).toBe(false);
    }
    expect(
      checkoutSchema.safeParse({ ...wilaya, delivery: { wilaya: '58', type: 'OFFICE' } }).success,
    ).toBe(true);
  });
});
