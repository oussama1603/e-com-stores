/**
 * Visitor analytics: page views recorded by the shops, and the figures the
 * dashboards show. Visitors are anonymous: an id is a hash of the IP address,
 * browser and store with a random secret of the day. The secret is deleted the
 * next day, so a visitor counts once per day and ids cannot be traced back.
 */
import { createHash, randomBytes } from 'node:crypto';
import {
  isBot,
  visitDevice,
  visitPath,
  visitSource,
  type LiveVisitors,
  type StatsRange,
  type VisitInput,
  type VisitorPage,
  type VisitorShare,
  type VisitorStats,
  type VisitorTotals,
} from '@multistore/shared';
import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { bucketStart, dateKey, statsWindow } from '../stats/stats.window.js';
import { markOnline, onlineVisitors } from './live.js';

/** Visits older than this are deleted. */
const KEEP_DAYS = 400;

let todaySalt: { day: string; salt: string } | null = null;

async function saltOf(day: string): Promise<string> {
  if (todaySalt?.day === day) return todaySalt.salt;
  // Several servers may start the day at once: the first secret written wins.
  await prisma.visitorSalt.createMany({
    data: [{ day, salt: randomBytes(32).toString('hex') }],
    skipDuplicates: true,
  });
  const row = await prisma.visitorSalt.findUniqueOrThrow({ where: { day } });
  await prisma.visitorSalt.deleteMany({ where: { day: { not: day } } });
  todaySalt = { day, salt: row.salt };
  return row.salt;
}

export interface VisitContext {
  ip: string;
  userAgent: string;
  /** The shop's address as the visitor sees it, so links inside it are not a source. */
  host: string | null;
}

/** Records a page view (or keeps a visitor online for a ping). Bots are ignored. */
export async function recordVisit(
  storeId: string,
  input: VisitInput,
  context: VisitContext,
): Promise<void> {
  if (isBot(context.userAgent)) return;
  const now = new Date();
  const salt = await saltOf(dateKey(now));
  const visitorId = createHash('sha256')
    .update(`${salt}|${storeId}|${context.ip}|${context.userAgent}`)
    .digest('hex')
    .slice(0, 32);
  const path = visitPath(input.path);
  markOnline(storeId, visitorId, path, now.getTime());
  if (input.kind === 'ping') return;
  await prisma.pageView.create({
    data: {
      storeId,
      visitorId,
      path,
      source: visitSource({
        referrer: input.referrer,
        search: input.search,
        ownHost: context.host,
      }),
      device: visitDevice(context.userAgent),
      createdAt: now,
    },
  });
}

/** Deletes visits older than KEEP_DAYS. */
export async function sweepOldVisits(): Promise<number> {
  const { count } = await prisma.pageView.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } },
  });
  return count;
}

interface StoreRef {
  id: string;
  name: string;
}

/** Product names for product pages, so "/products/basic-t-shirt" reads "Basic T-shirt". */
async function namePages<T extends { path: string; storeId: string }>(
  rows: T[],
): Promise<(T & { name: string | null })[]> {
  const wanted = rows
    .map((r) => ({ storeId: r.storeId, slug: /^\/products\/([^/]+)$/.exec(r.path)?.[1] }))
    .filter((r): r is { storeId: string; slug: string } => Boolean(r.slug));
  const products = wanted.length
    ? await prisma.product.findMany({
        where: {
          OR: wanted.map((w) => ({ storeId: w.storeId, slug: decodeURIComponent(w.slug) })),
        },
        select: { storeId: true, slug: true, name: true },
      })
    : [];
  const names = new Map(products.map((p) => [`${p.storeId}/${p.slug}`, p.name]));
  return rows.map((r) => {
    const slug = /^\/products\/([^/]+)$/.exec(r.path)?.[1];
    let name: string | null = null;
    if (slug) {
      try {
        name = names.get(`${r.storeId}/${decodeURIComponent(slug)}`) ?? null;
      } catch {
        name = null;
      }
    }
    return { ...r, name };
  });
}

/**
 * Visitor figures of some stores over a range. A visitor counts once per day
 * and per store, so the totals add up the daily visitors.
 */
export async function getVisitorStats(
  stores: StoreRef[],
  rangeKey: StatsRange,
  { perStore }: { perStore: boolean },
): Promise<VisitorStats> {
  const window = statsWindow(rangeKey);
  const ids = stores.map((s) => s.id);
  const storeNames = new Map(stores.map((s) => [s.id, s.name]));
  const inStores = Prisma.sql`store_id = ANY(${ids}::text[])`;

  const [daily, pages, sources, devices] = await Promise.all([
    prisma.$queryRaw<{ day: Date; store_id: string; visitors: bigint; views: bigint }[]>`
      SELECT date_trunc('day', created_at) AS day, store_id,
             COUNT(DISTINCT visitor_id) AS visitors, COUNT(*) AS views
      FROM page_views
      WHERE ${inStores} AND created_at >= ${window.previousFrom}
      GROUP BY 1, 2`,
    prisma.$queryRaw<{ store_id: string; path: string; views: bigint; visitors: bigint }[]>`
      SELECT store_id, path, COUNT(*) AS views, COUNT(DISTINCT visitor_id) AS visitors
      FROM page_views
      WHERE ${inStores} AND created_at >= ${window.from}
      GROUP BY 1, 2
      ORDER BY views DESC, path ASC
      LIMIT 8`,
    prisma.$queryRaw<{ key: string; visitors: bigint }[]>`
      SELECT source AS key, COUNT(DISTINCT (store_id, visitor_id)) AS visitors
      FROM page_views
      WHERE ${inStores} AND created_at >= ${window.from}
      GROUP BY 1
      ORDER BY visitors DESC, key ASC`,
    prisma.$queryRaw<{ key: string; visitors: bigint }[]>`
      SELECT device AS key, COUNT(DISTINCT (store_id, visitor_id)) AS visitors
      FROM page_views
      WHERE ${inStores} AND created_at >= ${window.from}
      GROUP BY 1
      ORDER BY visitors DESC`,
  ]);

  const series = new Map(window.buckets.map((b) => [dateKey(b), { visitors: 0, pageViews: 0 }]));
  const totals: VisitorTotals = { visitors: 0, pageViews: 0 };
  const previous: VisitorTotals = { visitors: 0, pageViews: 0 };
  const byStore = new Map<string, VisitorTotals>();
  for (const row of daily) {
    const visitors = Number(row.visitors);
    const views = Number(row.views);
    if (row.day < window.from) {
      previous.visitors += visitors;
      previous.pageViews += views;
      continue;
    }
    totals.visitors += visitors;
    totals.pageViews += views;
    const bucket = series.get(dateKey(bucketStart(row.day, window.granularity)));
    if (bucket) {
      bucket.visitors += visitors;
      bucket.pageViews += views;
    }
    const store = byStore.get(row.store_id) ?? { visitors: 0, pageViews: 0 };
    store.visitors += visitors;
    store.pageViews += views;
    byStore.set(row.store_id, store);
  }

  const named = await namePages(
    pages.map((p) => ({
      storeId: p.store_id,
      path: p.path,
      views: Number(p.views),
      visitors: Number(p.visitors),
    })),
  );
  const toShares = (rows: { key: string; visitors: bigint }[]): VisitorShare[] =>
    rows.map((r) => ({ key: r.key, visitors: Number(r.visitors) }));

  return {
    range: window.range,
    granularity: window.granularity,
    totals,
    previous,
    series: [...series].map(([date, v]) => ({ date, ...v })),
    topPages: named.map((p): VisitorPage => ({
      path: p.path,
      name: p.name,
      storeName: perStore ? (storeNames.get(p.storeId) ?? null) : null,
      views: p.views,
      visitors: p.visitors,
    })),
    sources: toShares(sources),
    devices: toShares(devices),
    stores: perStore
      ? stores
          .map((s) => ({
            id: s.id,
            name: s.name,
            ...(byStore.get(s.id) ?? { visitors: 0, pageViews: 0 }),
          }))
          .filter((s) => s.pageViews > 0)
          .sort((a, b) => b.visitors - a.visitors || b.pageViews - a.pageViews)
      : [],
  };
}

/** Who is in the shops right now, and pages opened in each of the last 30 minutes. */
export async function getLiveVisitors(
  stores: StoreRef[],
  { perStore }: { perStore: boolean },
): Promise<LiveVisitors> {
  const now = new Date();
  const ids = stores.map((s) => s.id);
  const firstMinute = new Date(Math.floor(now.getTime() / 60_000) * 60_000 - 29 * 60_000);
  const minuteRows = await prisma.$queryRaw<{ minute: Date; views: bigint }[]>`
    SELECT date_trunc('minute', created_at) AS minute, COUNT(*) AS views
    FROM page_views
    WHERE store_id = ANY(${ids}::text[]) AND created_at >= ${firstMinute}
    GROUP BY 1`;
  const minutes = Array.from({ length: 30 }, () => 0);
  for (const row of minuteRows) {
    const i = Math.round((row.minute.getTime() - firstMinute.getTime()) / 60_000);
    if (i >= 0 && i < 30) minutes[i] = Number(row.views);
  }

  const pageCounts = new Map<string, { storeId: string; path: string; visitors: number }>();
  const storeOnline: { id: string; name: string; online: number }[] = [];
  let total = 0;
  for (const store of stores) {
    const visitors = onlineVisitors(store.id, now.getTime());
    total += visitors.length;
    if (visitors.length)
      storeOnline.push({ id: store.id, name: store.name, online: visitors.length });
    for (const v of visitors) {
      const key = `${store.id}${v.path}`;
      const entry = pageCounts.get(key) ?? { storeId: store.id, path: v.path, visitors: 0 };
      entry.visitors += 1;
      pageCounts.set(key, entry);
    }
  }
  const top = [...pageCounts.values()]
    .sort((a, b) => b.visitors - a.visitors || a.path.localeCompare(b.path))
    .slice(0, 6);
  const storeNames = new Map(stores.map((s) => [s.id, s.name]));
  const named = await namePages(top);

  return {
    online: total,
    minutes,
    pages: named.map((p) => ({
      path: p.path,
      name: p.name,
      storeName: perStore ? (storeNames.get(p.storeId) ?? null) : null,
      visitors: p.visitors,
    })),
    stores: perStore ? storeOnline.sort((a, b) => b.online - a.online) : [],
    at: now.toISOString(),
  };
}

/** Stores of an owner, for the all-stores figures. */
export function ownerStores(ownerId: string): Promise<StoreRef[]> {
  return prisma.store.findMany({
    where: { ownerId },
    select: { id: true, name: true },
    orderBy: { createdAt: 'asc' },
  });
}
