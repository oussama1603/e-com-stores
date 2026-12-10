/** Where each store's uploaded images live in storage. */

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
