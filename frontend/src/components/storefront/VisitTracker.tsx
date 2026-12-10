'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useStorefront } from './StorefrontProvider';

const PING_MS = 20_000;

/**
 * Tells the shop's visitor analytics which page is open: once per page, then
 * a ping every 20 seconds while the tab is visible (for "online now"). Sends
 * no cookie or id of its own; the server makes an anonymous id of the day.
 * The owner's draft preview is not counted.
 */
export function VisitTracker() {
  const { store, basePath } = useStorefront();
  const pathname = usePathname();
  const path =
    (basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname) || '/';
  const lastView = useRef({ path: '', at: 0 });

  useEffect(() => {
    if (store.preview) return;
    const send = (kind: 'view' | 'ping') => {
      const body = JSON.stringify({ kind, path, ...(kind === 'view' ? arrival() : {}) });
      // The admin session cookie goes along, so the owner's own visits are left out.
      void fetch(`/api/storefront/${encodeURIComponent(store.slug)}/visits`, {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body,
      }).catch(() => undefined);
    };

    // React may run this twice for one page (development): count it once.
    const now = Date.now();
    if (lastView.current.path !== path || now - lastView.current.at > 2_000) send('view');
    lastView.current = { path, at: now };

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') send('ping');
    }, PING_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') send('ping');
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [store.preview, store.slug, path]);

  return null;
}

const ARRIVAL_KEY = 'ms-arrival';

/**
 * Where this visit came from: the referring site and the first page's query
 * (utm_source, fbclid...). Kept for the whole visit (the tab's session), so
 * every page of it has the same source.
 */
function arrival(): { referrer?: string; search?: string } {
  try {
    const saved = sessionStorage.getItem(ARRIVAL_KEY);
    if (saved) return JSON.parse(saved) as { referrer?: string; search?: string };
    let referrer = document.referrer;
    if (referrer && new URL(referrer).host === location.host) referrer = '';
    const value = {
      ...(referrer ? { referrer: referrer.slice(0, 500) } : {}),
      ...(location.search ? { search: location.search.slice(0, 1000) } : {}),
    };
    sessionStorage.setItem(ARRIVAL_KEY, JSON.stringify(value));
    return value;
  } catch {
    return {};
  }
}
