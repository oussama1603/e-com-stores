import { existsSync } from 'node:fs';
import type * as Playwright from 'playwright';
import { DESIGN_ERROR_CODES, DESIGN_IMAGE_MAX_MB, parseFigmaLink } from '@multistore/shared';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { HttpError } from '../../utils/http-error.js';
import { sniffImageType, stripImageMetadata, type SniffedImageType } from '../../utils/image.js';
import { readStyleHints } from './style-hints.js';
import { resolvePublicUrl, UnsafeUrlError } from './safe-url.js';

/** A picture of the reference design, ready to send to the AI. */
export interface DesignImage {
  data: Buffer;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Short description for logs and the UI, never sent to the AI. */
  label: string;
  /** Exact colors, fonts and shapes measured on a website, to help the AI. */
  styleHints?: string | null;
}

const MAX_BYTES = DESIGN_IMAGE_MAX_MB * 1024 * 1024;

function sourceError(message: string, status = 422): HttpError {
  return new HttpError(status, message, DESIGN_ERROR_CODES.sourceFailed);
}

function toDesignImage(buf: Buffer, label: string): DesignImage {
  const type: SniffedImageType | null = sniffImageType(buf);
  if (type !== 'image/png' && type !== 'image/jpeg' && type !== 'image/webp') {
    throw sourceError('Use a PNG, JPEG or WebP image');
  }
  return { data: stripImageMetadata(buf, type), mimeType: type, label };
}

/* Uploaded image */

export function fromUpload(file: { buffer: Buffer; originalname: string }): DesignImage {
  if (file.buffer.length > MAX_BYTES) {
    throw sourceError(`The image is larger than ${String(DESIGN_IMAGE_MAX_MB)} MB`, 413);
  }
  return toDesignImage(file.buffer, `image ${file.originalname.slice(0, 80)}`);
}

/* Website screenshot */

type PlaywrightModule = typeof Playwright;
let playwright: PlaywrightModule | null = null;
let lastFailedCheck = 0;

/**
 * Playwright with an installed Chromium. A success is kept; a failure is
 * checked again after a minute, so one hiccup (a restart, a busy disk) does
 * not turn website screenshots off until the server restarts.
 */
async function loadPlaywright(): Promise<PlaywrightModule | null> {
  if (playwright) return playwright;
  if (Date.now() - lastFailedCheck < 60_000) return null;
  try {
    const mod = await import('playwright');
    if (existsSync(mod.chromium.executablePath())) playwright = mod;
    else
      logger.warn(
        'Website screenshots: Chromium is not installed (npx playwright install chromium)',
      );
  } catch (error) {
    logger.warn({ err: error }, 'Website screenshots: Playwright could not be loaded');
  }
  if (!playwright) lastFailedCheck = Date.now();
  return playwright;
}

/** True when website screenshots can run on this server. */
export async function websiteScreenshotsAvailable(): Promise<boolean> {
  return env.WEBSITE_SCREENSHOTS && (await loadPlaywright()) !== null;
}

/** Text of the "checking your browser" pages that bot protection shows instead of the site. */
const BOT_CHECK =
  /performing security verification|verify you are (a )?human|checking your browser|just a moment\.\.\.|attention required|access denied|are you a robot|enable javascript and cookies to continue/i;

// A browser is heavy: at most two screenshots run at the same time.
let running = 0;
const MAX_RUNNING = 2;

export async function fromWebsite(rawUrl: string): Promise<DesignImage> {
  const pw = env.WEBSITE_SCREENSHOTS ? await loadPlaywright() : null;
  if (!pw) {
    throw new HttpError(
      503,
      'Website screenshots are not set up on this server. Upload an image of the website instead.',
      DESIGN_ERROR_CODES.sourceFailed,
    );
  }

  let target: Awaited<ReturnType<typeof resolvePublicUrl>>;
  try {
    target = await resolvePublicUrl(rawUrl);
  } catch (error) {
    if (error instanceof UnsafeUrlError) throw sourceError(error.message);
    throw error;
  }

  if (running >= MAX_RUNNING) {
    throw new HttpError(
      429,
      'Another website is being captured. Try again in a few seconds.',
      DESIGN_ERROR_CODES.busy,
    );
  }
  running++;

  const host = target.url.hostname.replace(/^\[|\]$/g, '');
  const browser = await pw.chromium.launch({
    // Pins the checked address, so a second DNS answer cannot point the browser elsewhere.
    args: [
      `--host-resolver-rules=MAP ${host} ${target.address.includes(':') ? `[${target.address}]` : target.address}`,
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 1600 },
      deviceScaleFactor: 1,
      acceptDownloads: false,
      javaScriptEnabled: true,
      serviceWorkers: 'block',
      locale: 'en-US',
    });
    const page = await context.newPage();

    // Every request the page makes, redirects included, must also go to a public address.
    // A shop page loads hundreds of files from a few hosts: each host is checked once.
    const hostChecks = new Map<string, Promise<boolean>>();
    const isPublicHost = (url: URL) => {
      const key = `${url.protocol}//${url.host}`;
      let check = hostChecks.get(key);
      if (!check) {
        check = resolvePublicUrl(`${key}/`).then(
          () => true,
          () => false,
        );
        hostChecks.set(key, check);
      }
      return check;
    };
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
      try {
        const parsed = new URL(url);
        if (parsed.hostname.replace(/^\[|\]$/g, '') === host) return await route.continue();
        if (url.length > 8_000 || !(await isPublicHost(parsed))) {
          return await route.abort('blockedbyclient');
        }
        return await route.continue();
      } catch {
        return route.abort('blockedbyclient').catch(() => undefined);
      }
    });
    // WebSockets are not covered by route(): close any the page opens.
    page.on('websocket', (ws) => {
      try {
        // Only the checked site itself may hold a socket open.
        if (new URL(ws.url()).hostname.replace(/^\[|\]$/g, '') !== host) void page.close();
      } catch {
        void page.close();
      }
    });

    // Wait for the site to answer, then give a slow shop page time to build itself.
    // Busy shops often need 10 to 20 seconds; if the page is still not ready, the
    // screenshot shows what has loaded instead of failing.
    let response;
    try {
      response = await page.goto(target.url.toString(), { waitUntil: 'commit', timeout: 20_000 });
    } catch (error) {
      logger.info({ err: error, host }, 'Website screenshot: page did not load');
      throw sourceError(
        `Could not open ${host}. Check the address, or upload a screenshot instead.`,
      );
    }
    const blockedMessage = `${host} blocks automated visits. Take a screenshot of it yourself and upload it instead.`;
    const status = response?.status() ?? 200;
    if (status === 401 || status === 403 || status === 429) throw sourceError(blockedMessage);
    if (status >= 400) {
      throw sourceError(`${host} answered with an error (${String(status)}). Check the address.`);
    }
    await page
      .waitForLoadState('domcontentloaded', { timeout: 25_000 })
      .catch(() =>
        logger.info({ host }, 'Website screenshot: page still loading, captured anyway'),
      );
    // Give images and fonts a little time, but do not wait for every tracker and ad.
    await page.waitForLoadState('load', { timeout: 8_000 }).catch(() => undefined);
    await page.waitForTimeout(1_000);
    // Bot checks (Cloudflare and others) would only show the AI a waiting page.
    const pageText = `${await page.title()} ${await page
      .locator('body')
      .innerText({ timeout: 2_000 })
      .catch(() => '')}`.slice(0, 3_000);
    if (BOT_CHECK.test(pageText)) {
      throw sourceError(blockedMessage);
    }
    const shot = await page.screenshot({ type: 'jpeg', quality: 80, fullPage: false });
    const styleHints = await readStyleHints(page);
    return { ...toDesignImage(shot, `website ${host}`), styleHints };
  } finally {
    running--;
    await browser.close().catch(() => undefined);
  }
}

/* Figma frame */

async function readLimited(res: Response, maxBytes: number): Promise<Buffer> {
  const declared = Number(res.headers.get('content-length') ?? 0);
  if (declared > maxBytes)
    throw sourceError(
      `The Figma frame image is larger than ${String(DESIGN_IMAGE_MAX_MB)} MB`,
      413,
    );
  const reader = res.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw sourceError(
        `The Figma frame image is larger than ${String(DESIGN_IMAGE_MAX_MB)} MB`,
        413,
      );
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export function figmaAvailable(): boolean {
  return Boolean(env.FIGMA_ACCESS_TOKEN);
}

interface FigmaNode {
  id: string;
  type: string;
  children?: FigmaNode[];
}

async function figmaApi<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.figma.com/v1${path}`, {
    headers: { 'X-Figma-Token': env.FIGMA_ACCESS_TOKEN ?? '' },
    redirect: 'error',
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status === 403) {
    throw sourceError('Figma refused access. Check that FIGMA_ACCESS_TOKEN can open this file.');
  }
  if (res.status === 404) throw sourceError('Figma could not find this file. Check the link.');
  if (res.status === 429) {
    throw new HttpError(429, 'Figma is busy. Try again in a minute.', DESIGN_ERROR_CODES.busy);
  }
  if (!res.ok) throw sourceError(`Figma answered with an error (${String(res.status)})`, 502);
  return (await res.json()) as T;
}

export async function fromFigma(link: string): Promise<DesignImage> {
  if (!figmaAvailable()) {
    throw new HttpError(
      503,
      'Figma links are not set up on this server. Export the frame as an image and upload it instead.',
      DESIGN_ERROR_CODES.sourceFailed,
    );
  }
  const parsed = parseFigmaLink(link);
  if (!parsed) throw sourceError('This is not a Figma file link');
  const { fileKey } = parsed;
  let { nodeId } = parsed;

  try {
    // No frame in the link: use the first top-level frame of the first page.
    if (!nodeId) {
      const file = await figmaApi<{ document: FigmaNode }>(`/files/${fileKey}?depth=2`);
      const page = file.document.children?.[0];
      const frame = page?.children?.find((n) =>
        ['FRAME', 'COMPONENT', 'SECTION', 'GROUP'].includes(n.type),
      );
      if (!frame)
        throw sourceError('The Figma file has no frame to read. Link to a frame instead.');
      nodeId = frame.id;
    }

    const images = await figmaApi<{ err: string | null; images: Record<string, string | null> }>(
      `/images/${fileKey}?ids=${encodeURIComponent(nodeId)}&format=png&scale=1`,
    );
    const imageUrl = images.images[nodeId];
    if (!imageUrl) throw sourceError('Figma could not render this frame. Link to another frame.');

    // The render is hosted by Figma; still refuse anything that is not public https.
    const { url } = await resolvePublicUrl(imageUrl);
    if (url.protocol !== 'https:')
      throw sourceError('Figma returned an unexpected image address', 502);
    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw sourceError('Could not download the Figma frame image', 502);
    return toDesignImage(await readLimited(res, MAX_BYTES), `figma ${fileKey}`);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error instanceof UnsafeUrlError) throw sourceError(error.message, 502);
    logger.warn({ err: error }, 'Figma source failed');
    throw sourceError('Could not reach Figma. Try again in a moment.', 502);
  }
}
