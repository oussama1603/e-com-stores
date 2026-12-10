import { describe, expect, it } from 'vitest';
import { getWilayaRates } from '../constants/algeria.js';
import { createStoreSchema } from '../schemas/store.js';

describe('standard wilaya delivery prices', () => {
  const rates = getWilayaRates();
  const of = (code: number) => rates.find((r) => r.code === code);

  it('charges 500 DA stop desk and 900 DA home in the north', () => {
    expect(of(16)).toEqual({ code: 16, home: 900, office: 500 }); // Alger
    expect(of(31)).toEqual({ code: 31, home: 900, office: 500 }); // Oran
    expect(of(5)).toEqual({ code: 5, home: 900, office: 500 }); // Batna (highlands)
  });

  it('charges 900 DA stop desk and 1300 DA home in the south', () => {
    expect(of(47)).toEqual({ code: 47, home: 1300, office: 900 }); // Ghardaïa
    expect(of(11)).toEqual({ code: 11, home: 1300, office: 900 }); // Tamanrasset
  });

  it('keeps the owner prices over the standard ones', () => {
    expect(
      getWilayaRates({ '16': { home: 700, office: null } }).find((r) => r.code === 16),
    ).toEqual({ code: 16, home: 700, office: null });
  });

  it('creates an Algerian store without a price file', () => {
    const parsed = createStoreSchema.safeParse({ name: 'Bazar', language: 'ar', currency: 'DZD' });
    expect(parsed.success).toBe(true);
  });
});
