'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { flushPixelQueue, startPixel, trackPixel } from '@/lib/meta-pixel';
import { useStorefront } from './StorefrontProvider';

// The page last counted, so a second run of the same effect is not a second view.
let lastView = { page: '', at: 0 };

/**
 * The store's Meta Pixel, loaded as soon as the shop opens when the owner
 * added one. The owner's draft preview never loads it, so previews do not
 * count as visits.
 */
export function MetaPixel() {
  const { store } = useStorefront();
  const pixelId = store.preview ? null : store.metaPixelId;
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    if (!pixelId) return;
    startPixel(pixelId);
    const page = `${pathname}?${search}`;
    const now = Date.now();
    if (lastView.page !== page || now - lastView.at > 2_000) trackPixel('PageView');
    lastView = { page, at: now };
    flushPixelQueue();
  }, [pixelId, pathname, search]);

  return null;
}

// When each page event was last raised: React may run a page's effect twice
// (development, or a quick re-render), and Meta should count the view once.
const recentEvents = new Map<string, number>();

/** Raises one pixel event when it is shown; renders nothing. */
export function PixelEvent({
  event,
  params,
  eventId,
  onceKey,
}: {
  event: Parameters<typeof trackPixel>[0];
  params?: Parameters<typeof trackPixel>[1];
  eventId?: string;
  /** Sent at most once per browser for this key (purchases, so a reload does not count twice). */
  onceKey?: string;
}) {
  const key = JSON.stringify([event, params, eventId]);
  useEffect(() => {
    if (onceKey) {
      try {
        if (localStorage.getItem(onceKey)) return;
        localStorage.setItem(onceKey, '1');
      } catch {
        // Storage blocked: send it anyway.
      }
    }
    const now = Date.now();
    if (now - (recentEvents.get(key) ?? 0) < 2_000) return;
    recentEvents.set(key, now);
    const [e, p, id] = JSON.parse(key) as [typeof event, typeof params, string | undefined];
    trackPixel(e, p, id);
  }, [key, onceKey]);
  return null;
}
