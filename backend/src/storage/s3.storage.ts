import type { SaveFileInput, StorageProvider, StoredFile } from './storage.interface.js';

/**
 * Placeholder for S3 (or any S3-compatible service). To enable it:
 *   1. npm install @aws-sdk/client-s3 -w backend
 *   2. Implement save with PutObjectCommand and delete with DeleteObjectCommand.
 *   3. Return the bucket or CDN URL from getUrl.
 *   4. Set STORAGE_DRIVER=s3 and add the bucket settings to the env schema.
 */
export class S3StorageProvider implements StorageProvider {
  save(_input: SaveFileInput): Promise<StoredFile> {
    return Promise.reject(new Error('S3 storage is not configured yet'));
  }

  delete(_key: string): Promise<void> {
    return Promise.reject(new Error('S3 storage is not configured yet'));
  }

  getUrl(key: string): string {
    return key;
  }
}
