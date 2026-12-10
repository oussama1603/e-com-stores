/**
 * Meta Pixel in the storefront. Nothing is loaded or sent until the shopper
 * accepts cookies (see MetaPixel.tsx); events raised before that wait in a
 * short queue and are dropped if the shopper declines.
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

export type PixelEventName =
  'PageView' | 'ViewContent' | 'Search' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';

export interface PixelParams {
  content_ids?: string[];
  content_type?: 'product';
  content_name?: string;
  contents?: { id: string; quantity: number; item_price?: number }[];
  num_items?: number;
  value?: number;
  currency?: string;
  search_string?: string;
}

interface PendingEvent {
  event: PixelEventName;
  params?: PixelParams;
  eventId?: string;
}

let loadedId: string | null = null;
let pending: PendingEvent[] = [];

function send({ event, params, eventId }: PendingEvent) {
  window.fbq?.('track', event, params ?? {}, eventId ? { eventID: eventId } : undefined);
}

/** Meta's loader: a small queueing stub, then fbevents.js from Meta's servers. */
function installStub() {
  if (window.fbq) return;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq ??= fbq;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
}

/** Loads the pixel once, after consent. Safe to call again with the same ID. */
export function startPixel(pixelId: string) {
  if (loadedId === pixelId) return;
  installStub();
  window.fbq?.('init', pixelId);
  loadedId = pixelId;
}

/** Sends the events raised before the pixel started. */
export function flushPixelQueue() {
  const queued = pending;
  pending = [];
  if (loadedId) queued.forEach(send);
}

/** The shopper declined: forget anything waiting. */
export function dropPixelQueue() {
  pending = [];
}

/** Sends an event now, or keeps it until consent is given (at most 20 wait). */
export function trackPixel(event: PixelEventName, params?: PixelParams, eventId?: string) {
  if (typeof window === 'undefined') return;
  if (loadedId) {
    send({ event, params, eventId });
    return;
  }
  if (pending.length < 20) pending.push({ event, params, eventId });
}

/** Pixel fields for a list of products with their quantities and prices. */
export function productsPixelParams(
  items: { productId: string | null; quantity: number; unitPrice: number }[],
  value: number,
  currency: string,
): PixelParams {
  const known = items.filter((i): i is typeof i & { productId: string } => Boolean(i.productId));
  return {
    content_type: 'product',
    content_ids: known.map((i) => i.productId),
    contents: known.map((i) => ({
      id: i.productId,
      quantity: i.quantity,
      item_price: i.unitPrice,
    })),
    num_items: items.reduce((sum, i) => sum + i.quantity, 0),
    value,
    currency,
  };
}
