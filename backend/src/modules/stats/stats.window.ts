/**
 * Time windows of the dashboards: which buckets a range has and which orders count.
 * Days, weeks (starting Monday) and months are in UTC.
 */
import {
  getStatsRange,
  type OrderStatus,
  type StatsGranularity,
  type StatsRange,
  type StorefrontPaymentMethod,
} from '@multistore/shared';

const DAY = 86_400_000;

export function isCounted(o: {
  status: OrderStatus;
  paymentMethod: StorefrontPaymentMethod;
}): boolean {
  return o.status !== 'CANCELLED' && !(o.paymentMethod === 'CARD' && o.status === 'PENDING');
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Start of the bucket that holds `date`. */
export function bucketStart(date: Date, granularity: StatsGranularity): Date {
  const day = startOfUtcDay(date);
  if (granularity === 'day') return day;
  if (granularity === 'week') {
    const sinceMonday = (day.getUTCDay() + 6) % 7;
    return new Date(day.getTime() - sinceMonday * DAY);
  }
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));
}

function addBuckets(date: Date, granularity: StatsGranularity, n: number): Date {
  if (granularity === 'day') return new Date(date.getTime() + n * DAY);
  if (granularity === 'week') return new Date(date.getTime() + n * 7 * DAY);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1));
}

export const dateKey = (date: Date) => date.toISOString().slice(0, 10);

export interface StatsWindow {
  range: StatsRange;
  granularity: StatsGranularity;
  /** First bucket of the chart. */
  from: Date;
  /** Start of the previous period of the same length. */
  previousFrom: Date;
  buckets: Date[];
}

export function statsWindow(rangeKey: StatsRange, now = new Date()): StatsWindow {
  const range = getStatsRange(rangeKey);
  const { granularity } = range;
  const count =
    granularity === 'day' ? range.days : granularity === 'week' ? Math.ceil(range.days / 7) : 12;
  const last = bucketStart(now, granularity);
  const from = addBuckets(last, granularity, -(count - 1));
  const buckets = Array.from({ length: count }, (_, i) => addBuckets(from, granularity, i));
  const previousFrom = new Date(from.getTime() - (now.getTime() - from.getTime()));
  return { range: range.key, granularity, from, previousFrom, buckets };
}
