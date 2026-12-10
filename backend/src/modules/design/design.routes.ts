import {
  bannerRequestSchema,
  DESIGN_IMAGE_MAX_MB,
  DESIGN_IMAGE_TYPES,
  designUrlSchema,
  figmaLinkSchema,
  storeThemeSchema,
  type ApiErrorBody,
} from '@multistore/shared';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { ownedStore } from '../../middleware/store-ownership.js';
import { validateBody } from '../../middleware/validate.js';
import { HttpError } from '../../utils/http-error.js';
import { generateBanner } from './banner.js';
import * as service from './design.service.js';
import { fromFigma, fromUpload, fromWebsite, type DesignImage } from './sources.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: DESIGN_IMAGE_MAX_MB * 1024 * 1024, files: 1, fields: 4 },
  fileFilter: (_req, file, cb) => {
    if ((DESIGN_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) cb(null, true);
    else cb(HttpError.badRequest('Use a PNG, JPEG or WebP image'));
  },
});

/** The free AI tier has small quotas: a few generations per owner and minute is plenty. */
const generateRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.isProduction ? 10 : 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? 'anonymous',
  handler: (_req, res) => {
    const body: ApiErrorBody = {
      error: { code: 'AI_BUSY', message: 'AI design is busy, try again in a minute' },
    };
    res.status(429).json(body);
  },
});

/** Pictures are slower and costlier than reading a design: fewer per owner. */
const bannerRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.isProduction ? 5 : 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? 'anonymous',
  handler: (_req, res) => {
    const body: ApiErrorBody = {
      error: {
        code: 'AI_BUSY',
        message: 'You made several pictures in a row. Try again in a few minutes.',
      },
    };
    res.status(429).json(body);
  },
});

const generateFieldsSchema = z.discriminatedUnion('source', [
  z.object({ source: z.literal('image') }),
  z.object({ source: z.literal('url'), url: designUrlSchema }),
  z.object({ source: z.literal('figma'), url: figmaLinkSchema }),
]);

/**
 * Mounted at /api/stores/:storeId/design, after requireAuth and loadOwnedStore.
 *
 *   GET    /                 published theme, draft, preview token, what is available
 *   POST   /generate         multipart: source=image + file "image", or source=url|figma + url
 *   PUT    /draft            save manual adjustments as the draft
 *   POST   /draft/publish    make the draft the live theme
 *   DELETE /draft            throw the draft away
 *   POST   /banner           { tags, apply } make a banner picture from the store's tags
 */
export const designRouter = Router({ mergeParams: true });

designRouter.get('/', async (req, res) => {
  res.json({ data: await service.getDesignState(ownedStore(req)) });
});

designRouter.post('/generate', generateRateLimit, upload.single('image'), async (req, res) => {
  const store = ownedStore(req);
  const parsed = generateFieldsSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const fields: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'source');
      (fields[key] ??= []).push(issue.message);
    }
    throw HttpError.badRequest('Choose a design source', fields);
  }

  let image: DesignImage;
  switch (parsed.data.source) {
    case 'image':
      if (!req.file) throw HttpError.badRequest('Choose an image', { image: ['Choose an image'] });
      image = fromUpload(req.file);
      break;
    case 'url':
      image = await fromWebsite(parsed.data.url);
      break;
    case 'figma':
      image = await fromFigma(parsed.data.url);
      break;
  }

  res.status(201).json({ data: await service.generateDraft(store, image) });
});

designRouter.post(
  '/banner',
  bannerRateLimit,
  validateBody(bannerRequestSchema),
  async (req, res) => {
    const { tags, apply } = req.body as { tags: string[]; apply: boolean };
    res.status(201).json({ data: await generateBanner(ownedStore(req), tags, apply) });
  },
);

designRouter.put('/draft', validateBody(storeThemeSchema), async (req, res) => {
  res.json({ data: await service.saveDraft(ownedStore(req), req.body) });
});

designRouter.post('/draft/publish', async (req, res) => {
  res.json({ data: await service.publishDraft(ownedStore(req)) });
});

designRouter.delete('/draft', async (req, res) => {
  res.json({ data: await service.discardDraft(ownedStore(req)) });
});
