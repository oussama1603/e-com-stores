import { describe, expect, it } from 'vitest';
import { isStoreImageKey } from '../utils/store-images.js';

describe('isStoreImageKey', () => {
  it("accepts files in the store's own product and branding folders", () => {
    expect(isStoreImageKey('s1', 'products/s1/a.webp')).toBe(true);
    expect(isStoreImageKey('s1', 'branding/s1/logo.png')).toBe(true);
  });

  it("refuses another store's files and look-alike folders", () => {
    expect(isStoreImageKey('s1', 'products/s2/a.webp')).toBe(false);
    expect(isStoreImageKey('s1', 'products/s10/a.webp')).toBe(false);
    expect(isStoreImageKey('s1', 'products/s1')).toBe(false);
  });

  it('refuses paths that climb out of the folder', () => {
    expect(isStoreImageKey('s1', 'products/s1/../s2/a.webp')).toBe(false);
  });
});
