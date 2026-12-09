export interface SaveFileInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  /** Logical folder, e.g. "products/<storeId>". */
  folder: string;
}

export interface StoredFile {
  /** Provider-specific identifier used to delete the file later. */
  key: string;
  /** URL the browser can load the file from. */
  url: string;
  size: number;
  mimeType: string;
}

/**
 * Where uploaded files live. The app depends only on this interface, so moving
 * from local disk to S3 means adding a provider, not changing callers.
 */
export interface StorageProvider {
  save(input: SaveFileInput): Promise<StoredFile>;
  delete(key: string): Promise<void>;
  getUrl(key: string): string;
}
