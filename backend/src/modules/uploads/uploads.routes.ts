import { ALLOWED_IMAGE_TYPES, MAX_PRODUCT_IMAGES, type UploadedImage } from '@multistore/shared';
import { Router } from 'express';
import multer from 'multer';
import { env } from '../../config/env.js';
import { ownedStore } from '../../middleware/store-ownership.js';
import { storage } from '../../storage/index.js';
import { HttpError } from '../../utils/http-error.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: MAX_PRODUCT_IMAGES },
  fileFilter: (_req, file, cb) => {
    if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) cb(null, true);
    else cb(HttpError.badRequest('Only JPEG, PNG, WebP and GIF images are allowed'));
  },
});

/**
 * Checks the file's first bytes, because the declared MIME type comes from the
 * client and can be anything. SVG is deliberately not accepted (it can carry scripts).
 */
function sniffImageType(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'image/png';
  if (buf.length >= 6 && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('ascii')))
    return 'image/gif';
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  )
    return 'image/webp';
  return null;
}

/** Folder for a store's product images; product inputs may only reference keys inside it. */
export function productImageFolder(storeId: string): string {
  return `products/${storeId}`;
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

  const saved: UploadedImage[] = [];
  for (const file of files) {
    const stored = await storage.save({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: sniffImageType(file.buffer) ?? file.mimetype,
      folder: productImageFolder(store.id),
    });
    saved.push({ url: stored.url, storageKey: stored.key });
  }

  res.status(201).json({ data: saved });
});
