/**
 * Who has a shop page open right now. Shops send a ping every 20 seconds while
 * a page is visible; a visitor is online while seen within the last minute.
 * Kept in memory: it is about the present, and refills within seconds after a
 * restart. (Several API servers would each see only their own visitors.)
 */
const ONLINE_MS = 60_000;
const MAX_PER_STORE = 20_000;

const online = new Map<string, Map<string, { path: string; seen: number }>>();

export function markOnline(storeId: string, visitorId: string, path: string, now = Date.now()) {
  let visitors = online.get(storeId);
  if (!visitors) {
    visitors = new Map();
    online.set(storeId, visitors);
  }
  if (visitors.size >= MAX_PER_STORE && !visitors.has(visitorId)) prune(storeId, now);
  if (visitors.size >= MAX_PER_STORE && !visitors.has(visitorId)) return;
  visitors.delete(visitorId);
  visitors.set(visitorId, { path, seen: now });
}

function prune(storeId: string, now: number) {
  const visitors = online.get(storeId);
  if (!visitors) return;
  // Oldest first: entries are re-inserted on each ping.
  for (const [id, v] of visitors) {
    if (now - v.seen <= ONLINE_MS) break;
    visitors.delete(id);
  }
  if (visitors.size === 0) online.delete(storeId);
}

/** The online visitors of a store and the page each one has open. */
export function onlineVisitors(storeId: string, now = Date.now()): { path: string }[] {
  prune(storeId, now);
  return [...(online.get(storeId)?.values() ?? [])].map((v) => ({ path: v.path }));
}

/** For tests. */
export function resetOnline() {
  online.clear();
}
