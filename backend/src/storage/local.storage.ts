import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { SaveFileInput, StorageProvider, StoredFile } from './storage.interface.js';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

/** Stores files on local disk, served by Express under `publicPath`. Development only. */
export class LocalStorageProvider implements StorageProvider {
  constructor(
    private readonly rootDir: string,
    private readonly publicPath: string,
  ) {}

  async save({ buffer, mimeType, folder }: SaveFileInput): Promise<StoredFile> {
    const safeFolder = folder
      .split('/')
      .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ''))
      .filter(Boolean)
      .join('/');
    const ext = EXTENSIONS[mimeType] ?? '';
    const key = `${safeFolder}/${randomUUID()}${ext}`;
    const absolute = this.resolveKey(key);

    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, buffer);

    return { key, url: this.getUrl(key), size: buffer.length, mimeType };
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolveKey(key), { force: true });
  }

  getUrl(key: string): string {
    return `${this.publicPath}/${key}`;
  }

  /** Maps a key to a path inside rootDir, refusing anything that escapes it. */
  private resolveKey(key: string): string {
    const absolute = path.resolve(this.rootDir, key);
    const root = path.resolve(this.rootDir) + path.sep;
    if (!absolute.startsWith(root)) {
      throw new Error('Invalid storage key');
    }
    return absolute;
  }
}
