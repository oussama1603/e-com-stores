import { env } from '../config/env.js';
import { LocalStorageProvider } from './local.storage.js';
import { S3StorageProvider } from './s3.storage.js';
import type { StorageProvider } from './storage.interface.js';

export type { SaveFileInput, StorageProvider, StoredFile } from './storage.interface.js';

function createStorage(): StorageProvider {
  switch (env.STORAGE_DRIVER) {
    case 's3':
      return new S3StorageProvider();
    case 'local':
      return new LocalStorageProvider(env.uploadDirAbsolute, env.PUBLIC_UPLOAD_PATH);
  }
}

export const storage = createStorage();
