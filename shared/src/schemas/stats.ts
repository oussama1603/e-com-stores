/**
 * Dashboard statistics: the time ranges the dashboards offer.
 *
 * Revenue counts every order except cancelled ones and card orders still
 * waiting for payment (those are not money yet). Cash on delivery orders
 * count from the moment they are placed.
 */
import { z } from 'zod';

export const STATS_RANGES = [
  { key: '7d', label: 'Last 7 days', days: 7, granularity: 'day' },
  { key: '30d', label: 'Last 30 days', days: 30, granularity: 'day' },
  { key: '90d', label: 'Last 90 days', days: 90, granularity: 'week' },
  { key: '12m', label: 'Last 12 months', days: 365, granularity: 'month' },
] as const;
export type StatsRange = (typeof STATS_RANGES)[number]['key'];
export type StatsGranularity = (typeof STATS_RANGES)[number]['granularity'];

export const statsQuerySchema = z.object({
  range: z
    .enum(STATS_RANGES.map((r) => r.key) as [StatsRange, ...StatsRange[]])
    .catch('30d')
    .default('30d'),
});
export type StatsQuery = z.infer<typeof statsQuerySchema>;

export function getStatsRange(key: string) {
  return STATS_RANGES.find((r) => r.key === key) ?? STATS_RANGES[1];
}
