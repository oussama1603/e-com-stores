import {
  applyAiDesign,
  DESIGN_ERROR_CODES,
  parseStoreSettings,
  parseStoreTheme,
  storeThemeSchema,
  type DesignCapabilities,
  type DesignGenerateResult,
  type DesignState,
  type StoreTheme,
} from '@multistore/shared';
import { Prisma, type Store } from '../../generated/prisma/client.js';
import { signThemePreview } from '../../lib/jwt.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { storage } from '../../storage/index.js';
import { HttpError } from '../../utils/http-error.js';
import { isStoreImageKey } from '../../utils/store-images.js';
import { AiBusyError, designAI } from './providers/index.js';
import { bannerAvailable } from './banner.js';
import { figmaAvailable, websiteScreenshotsAvailable, type DesignImage } from './sources.js';

export async function getCapabilities(): Promise<DesignCapabilities> {
  return {
    ai: designAI.configured,
    provider: designAI.name,
    url: await websiteScreenshotsAvailable(),
    figma: figmaAvailable(),
    banner: bannerAvailable(),
  };
}

function readDraft(store: Store): StoreTheme | null {
  if (store.themeDraft === null) return null;
  const parsed = storeThemeSchema.safeParse(store.themeDraft);
  return parsed.success ? parsed.data : null;
}

export async function getDesignState(store: Store): Promise<DesignState> {
  const draft = readDraft(store);
  return {
    theme: parseStoreTheme(store.theme),
    draft,
    previewToken: draft ? signThemePreview(store.id) : null,
    capabilities: await getCapabilities(),
    tags: parseStoreSettings(store.settings, store.language, store.name).tags,
  };
}

/**
 * Asks the AI to read the reference and saves the result as the draft. The
 * published theme is not touched until the owner publishes. Regenerating
 * starts again from the published theme, so the store's texts and images stay.
 */
export async function generateDraft(
  store: Store,
  image: DesignImage,
): Promise<DesignGenerateResult> {
  if (!designAI.configured) {
    throw new HttpError(
      503,
      'AI design is not set up on this server. Your store keeps its default template.',
      DESIGN_ERROR_CODES.notConfigured,
    );
  }

  const started = Date.now();
  let design;
  try {
    design = await designAI.describeDesign(image);
  } catch (error) {
    if (error instanceof AiBusyError) {
      throw new HttpError(429, 'AI design is busy, try again in a minute', DESIGN_ERROR_CODES.busy);
    }
    throw new HttpError(
      502,
      'The AI could not read this design. Try again, or use another image.',
      DESIGN_ERROR_CODES.failed,
    );
  }
  logger.info(
    { storeId: store.id, source: image.label, provider: designAI.name, ms: Date.now() - started },
    'AI design generated',
  );

  const draft = applyAiDesign(design, parseStoreTheme(store.theme));
  await prisma.store.update({ where: { id: store.id }, data: { themeDraft: draft } });
  return { draft, summary: design.summary, previewToken: signThemePreview(store.id) };
}

/** Manual adjustments to the draft (or a new draft made from the published theme). */
/**
 * Section images must be files uploaded to this store; their URLs are derived
 * from the storage key, so a theme cannot point at an outside address.
 */
function checkThemeImages(storeId: string, theme: StoreTheme): StoreTheme {
  return {
    ...theme,
    sections: theme.sections.map((section) => {
      if (section.type !== 'hero') return section;
      const check = (image: { url: string; storageKey: string }) => {
        if (!isStoreImageKey(storeId, image.storageKey)) {
          throw HttpError.badRequest('A section image does not belong to this store');
        }
        return { ...image, url: storage.getUrl(image.storageKey) };
      };
      return {
        ...section,
        image: section.image ? check(section.image) : null,
        slides: section.slides.map(check),
      };
    }),
  };
}

export async function saveDraft(store: Store, input: StoreTheme): Promise<DesignState> {
  const theme = checkThemeImages(store.id, input);
  const updated = await prisma.store.update({
    where: { id: store.id },
    data: { themeDraft: theme },
  });
  return getDesignState(updated);
}

export async function publishDraft(store: Store): Promise<DesignState> {
  const draft = readDraft(store);
  if (!draft) throw HttpError.conflict('There is no draft design to publish');
  const updated = await prisma.store.update({
    where: { id: store.id },
    data: { theme: draft, themeDraft: Prisma.DbNull },
  });
  return getDesignState(updated);
}

export async function discardDraft(store: Store): Promise<DesignState> {
  const updated = await prisma.store.update({
    where: { id: store.id },
    data: { themeDraft: Prisma.DbNull },
  });
  return getDesignState(updated);
}
