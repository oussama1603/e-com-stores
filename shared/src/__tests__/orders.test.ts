import { describe, expect, it } from 'vitest';
import { nextOrderStatuses } from '../schemas/order.js';

describe('nextOrderStatuses', () => {
  it('lets a cash order be paid, shipped or cancelled while pending', () => {
    expect(nextOrderStatuses('PENDING', 'CASH_ON_DELIVERY')).toEqual([
      'PAID',
      'SHIPPED',
      'CANCELLED',
    ]);
  });

  it('only lets an unpaid card order be cancelled (Stripe marks it paid)', () => {
    expect(nextOrderStatuses('PENDING', 'CARD')).toEqual(['CANCELLED']);
  });

  it('ships paid orders and delivers shipped ones', () => {
    expect(nextOrderStatuses('PAID', 'CARD')).toEqual(['SHIPPED', 'CANCELLED']);
    expect(nextOrderStatuses('SHIPPED', 'CASH_ON_DELIVERY')).toEqual(['DELIVERED', 'CANCELLED']);
  });

  it('treats delivered and cancelled as final', () => {
    for (const method of ['CARD', 'CASH_ON_DELIVERY'] as const) {
      expect(nextOrderStatuses('DELIVERED', method)).toEqual([]);
      expect(nextOrderStatuses('CANCELLED', method)).toEqual([]);
    }
  });
});
