'use client';

import { createContext, useContext } from 'react';

/** What the banner editor needs from the Design page: whether pictures can be made, and the tags. */
export interface BannerTools {
  available: boolean;
  tags: string[];
  setTags: (tags: string[]) => void;
}

export const BannerContext = createContext<BannerTools>({
  available: false,
  tags: [],
  setTags: () => undefined,
});

export const useBannerTools = () => useContext(BannerContext);
