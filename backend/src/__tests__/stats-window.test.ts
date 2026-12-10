import { describe, expect, it } from 'vitest';
import { bucketStart, dateKey, isCounted, statsWindow } from '../modules/stats/stats.window.js';

// A Wednesday afternoon, UTC.
const now = new Date('2026-12-09T15:30:00Z');

describe('isCounted', () => {
  it('counts cash orders as soon as they are placed', () => {
    expect(isCounted({ status: 'PENDING', paymentMethod: 'CASH_ON_DELIVERY' })).toBe(true);
  });

  it('leaves out cancelled orders and unpaid card orders', () => {
    expect(isCounted({ status: 'CANCELLED', paymentMethod: 'CASH_ON_DELIVERY' })).toBe(false);
    expect(isCounted({ status: 'PENDING', paymentMethod: 'CARD' })).toBe(false);
    expect(isCounted({ status: 'PAID', paymentMethod: 'CARD' })).toBe(true);
  });
});

describe('bucketStart', () => {
  it('starts weeks on Monday and months on the 1st, in UTC', () => {
    expect(dateKey(bucketStart(now, 'day'))).toBe('2026-12-09');
    expect(dateKey(bucketStart(now, 'week'))).toBe('2026-12-07');
    expect(dateKey(bucketStart(new Date('2026-12-06T23:59:00Z'), 'week'))).toBe('2026-11-30');
    expect(dateKey(bucketStart(now, 'month'))).toBe('2026-12-01');
  });
});

describe('statsWindow', () => {
  it('has one bucket per day for 7 and 30 days, ending today', () => {
    const week = statsWindow('7d', now);
    expect(week.buckets.map(dateKey)).toEqual([
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ]);
    expect(statsWindow('30d', now).buckets).toHaveLength(30);
  });

  it('uses 13 weeks for 90 days and 12 months for a year', () => {
    const quarter = statsWindow('90d', now);
    expect(quarter.granularity).toBe('week');
    expect(quarter.buckets).toHaveLength(13);
    expect(dateKey(quarter.buckets.at(-1)!)).toBe('2026-12-07');

    const year = statsWindow('12m', now);
    expect(year.buckets.map(dateKey)[0]).toBe('2026-01-01');
    expect(dateKey(year.buckets.at(-1)!)).toBe('2026-12-01');
  });

  it('compares with a previous period of the same length', () => {
    const w = statsWindow('7d', now);
    expect(now.getTime() - w.from.getTime()).toBe(w.from.getTime() - w.previousFrom.getTime());
  });
});
