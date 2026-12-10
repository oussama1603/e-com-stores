import { ALLOWED_IMAGE_TYPES, MAX_PRODUCT_IMAGES, type UploadedImage } from '@multistore/shared';
import { Router } from 'express';
import multer from 'multer';
import { env } from '../../config/env.js';
import { ownedStore } from '../../middleware/store-ownership.js';
import { storage } from '../../storage/index.js';
import { HttpError } from '../../utils/http-error.js';
import { sniffImageType } from '../../utils/image.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: MAX_PRODUCT_IMAGES },
  fileFilter: (_req, file, cb) => {
    if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) cb(null, true);
    else cb(HttpError.badRequest('Only JPEG, PNG, WebP and GIF images are allowed'));
  },
});

/** Folder for a store's product images; product inputs may only reference keys inside it. */
export function productImageFolder(storeId: string): string {
  return `products/${storeId}`;
}

/**
 * Folder for a store's logo and theme images (uploaded with ?folder=branding).
 * The logo and the hero image may only reference keys in this folder or in the
 * product folder.
 */
export function brandingFolder(storeId: string): string {
  return `branding/${storeId}`;
}

/** Whether `key` is a file uploaded to one of this store's folders. */
export function isStoreImageKey(storeId: string, key: string): boolean {
  if (key.includes('..')) return false;
  return [productImageFolder(storeId), brandingFolder(storeId)].some((folder) =>
    key.startsWith(`${folder}/`),
  );
}

/** Mounted at /api/stores/:storeId/uploads, after requireAuth and loadOwnedStore. */
export const uploadsRouter = Router({ mergeParams: true });

uploadsRouter.post('/images', upload.array('files', MAX_PRODUCT_IMAGES), async (req, res) => {
  const store = ownedStore(req);
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw HttpError.badRequest('Choose at least one image');

  for (const file of files) {
    if (!sniffImageType(file.buffer)) {
      throw HttpError.badRequest(`"${file.originalname}" is not a valid image file`);
    }
  }

  const folder =
    req.query.folder === 'branding' ? brandingFolder(store.id) : productImageFolder(store.id);
  const saved: UploadedImage[] = [];
  for (const file of files) {
    const stored = await storage.save({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: sniffImageType(file.buffer) ?? file.mimetype,
      folder,
    });
    saved.push({ url: stored.url, storageKey: stored.key });
  }

  res.status(201).json({ data: saved });
});
