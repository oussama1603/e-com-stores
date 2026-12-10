'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { PAGE_URL_SLUGS } from '@/lib/storefront-format';
import { dropPixelQueue, flushPixelQueue, startPixel, trackPixel } from '@/lib/meta-pixel';
import { sfButton } from './ui';
import { useStorefront } from './StorefrontProvider';

type Consent = 'granted' | 'denied' | 'unknown' | 'server';

const listeners = new Set<() => void>();
const consentKey = (storeId: string) => `sf-consent:${storeId}`;

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function readConsent(storeId: string): Consent {
  try {
    const value = localStorage.getItem(consentKey(storeId));
    return value === 'granted' || value === 'denied' ? value : 'unknown';
  } catch {
    return 'unknown';
  }
}

function saveConsent(storeId: string, value: 'granted' | 'denied') {
  try {
    localStorage.setItem(consentKey(storeId), value);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  listeners.forEach((l) => l());
}

/**
 * The store's Meta Pixel and the cookie banner that comes first. Shown only
 * when the owner added a pixel; nothing loads until the shopper accepts. The
 * owner's draft preview never loads it, so previews do not count as visits.
 */
export function MetaPixel() {
  const { store, messages, href } = useStorefront();
  const pixelId = store.preview ? null : store.metaPixelId;
  const consent = useSyncExternalStore<Consent>(
    subscribe,
    () => readConsent(store.id),
    () => 'server',
  );
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    if (!pixelId) return;
    if (consent === 'denied') dropPixelQueue();
    if (consent !== 'granted') return;
    startPixel(pixelId);
    trackPixel('PageView');
    flushPixelQueue();
  }, [pixelId, consent, pathname, search]);

  if (!pixelId || consent !== 'unknown') return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={messages.consent.text}
      className="enter-up fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface) p-4 text-sm text-(--sf-text) shadow-lg sm:flex sm:items-center sm:gap-4"
    >
      <p className="flex-1">
        {messages.consent.text}{' '}
        <Link
          href={href(`/pages/${PAGE_URL_SLUGS.privacy}`)}
          className="text-(--sf-primary) underline"
        >
          {messages.consent.privacy}
        </Link>
      </p>
      <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
        <button
          type="button"
          className={sfButton({ variant: 'outline', size: 'sm' })}
          onClick={() => saveConsent(store.id, 'denied')}
        >
          {messages.consent.decline}
        </button>
        <button
          type="button"
          className={sfButton({ size: 'sm' })}
          onClick={() => saveConsent(store.id, 'granted')}
        >
          {messages.consent.accept}
        </button>
      </div>
    </div>
  );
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
