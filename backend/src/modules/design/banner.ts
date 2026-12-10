import {
  DESIGN_ERROR_CODES,
  parseStoreSettings,
  parseStoreTheme,
  type BannerResult,
} from '@multistore/shared';
import type { Store } from '../../generated/prisma/client.js';
import { env } from '../../config/env.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { sniffImageType } from '../../utils/image.js';
import { storage } from '../../storage/index.js';
import { HttpError } from '../../utils/http-error.js';
import { brandingFolder } from '../../utils/store-images.js';
import { bannerPrompt, withBannerImage } from './banner-theme.js';

/** Banner pictures need a Cloudflare account ID and API token. */
export function bannerAvailable(): boolean {
  return Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN);
}

function failed(message = 'The banner picture could not be made. Try again in a minute.') {
  return new HttpError(502, message, DESIGN_ERROR_CODES.failed);
}

/** One picture from Cloudflare Workers AI (JSON with base64, or the image itself). */
async function makePicture(prompt: string): Promise<Buffer> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    env.CLOUDFLARE_ACCOUNT_ID ?? '',
  )}/ai/run/${env.CLOUDFLARE_IMAGE_MODEL}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN ?? ''}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, steps: 8 }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    logger.warn({ err: error }, 'Banner picture: Cloudflare did not answer');
    throw failed();
  }

  if (res.status === 429) {
    throw new HttpError(
      429,
      'Picture making is busy, try again in a minute',
      DESIGN_ERROR_CODES.busy,
    );
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    logger.warn(
      { status: res.status, body: text.slice(0, 500) },
      'Banner picture: Cloudflare error',
    );
    if (res.status === 401 || res.status === 403) {
      throw failed(
        'Picture making is not set up correctly on this server (Cloudflare refused it).',
      );
    }
    throw failed();
  }

  const type = res.headers.get('content-type') ?? '';
  if (type.startsWith('image/')) return Buffer.from(await res.arrayBuffer());
  const body = (await res.json().catch(() => null)) as {
    result?: { image?: string };
  } | null;
  const base64 = body?.result?.image;
  if (!base64) throw failed();
  return Buffer.from(base64, 'base64');
}

/**
 * Makes a banner picture from the store's tags and saves it in the store's
 * branding folder. The tags are remembered in the store settings. With
 * `apply`, the picture goes straight into the published home page banner
 * (used right after a store is created); otherwise the owner places it in
 * the Design tab.
 */
export async function generateBanner(
  store: Store,
  tags: string[],
  apply: boolean,
): Promise<BannerResult> {
  if (!bannerAvailable()) {
    throw new HttpError(
      503,
      'Banner pictures are not set up on this server. Upload a picture instead.',
      DESIGN_ERROR_CODES.notConfigured,
    );
  }

  const picture = await makePicture(bannerPrompt(tags));
  const mimeType = sniffImageType(picture);
  if (mimeType !== 'image/png' && mimeType !== 'image/jpeg' && mimeType !== 'image/webp') {
    throw failed();
  }
  const saved = await storage.save({
    buffer: picture,
    originalName: `banner.${mimeType.split('/')[1] ?? 'jpg'}`,
    mimeType,
    folder: brandingFolder(store.id),
  });
  const image = { url: saved.url, storageKey: saved.key };

  const settings = parseStoreSettings(store.settings, store.language, store.name);
  await prisma.store.update({
    where: { id: store.id },
    data: {
      settings: { ...settings, tags },
      ...(apply ? { theme: withBannerImage(parseStoreTheme(store.theme), image) } : {}),
    },
  });
  return { image, tags };
}
