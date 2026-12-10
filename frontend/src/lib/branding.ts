import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_UPLOAD_MB,
  type ApiSuccess,
  type UploadedImage,
} from '@multistore/shared';
import { api } from './api-client';

/** Checks a chosen file before uploading it; returns an error message or null. */
export function checkImageFile(file: File): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return 'Use a JPEG, PNG, WebP or GIF image.';
  }
  if (file.size > MAX_IMAGE_UPLOAD_MB * 1024 * 1024) {
    return `The image must be at most ${MAX_IMAGE_UPLOAD_MB} MB.`;
  }
  return null;
}

/** Uploads a logo or theme image to the store's branding folder. */
export async function uploadBrandingImage(storeId: string, file: File): Promise<UploadedImage> {
  const form = new FormData();
  form.append('files', file);
  const { data } = await api.post<ApiSuccess<UploadedImage[]>>(
    `/api/stores/${storeId}/uploads/images?folder=branding`,
    form,
  );
  const image = data[0];
  if (!image) throw new Error('The upload failed. Please try again.');
  return image;
}
