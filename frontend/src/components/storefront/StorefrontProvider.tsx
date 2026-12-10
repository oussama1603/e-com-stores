'use client';

import {
  interpolate,
  pluralize,
  type MessageValues,
  type Messages,
  type PluralMessage,
  type StorefrontAddressKind,
  type StorefrontStore,
} from '@multistore/shared';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { formatPrice, storeHref } from '@/lib/storefront-format';

export interface StorefrontContextValue {
  store: StorefrontStore;
  messages: Messages;
  basePath: string;
  /** How the shopper reached the store: subdomain, /store/<slug> path or custom domain. */
  address: StorefrontAddressKind;
  /** Link to a path inside the store, e.g. href('/cart'). */
  href: (path?: string) => string;
  money: (amount: number, currency?: string) => string;
  t: (template: string, values?: MessageValues) => string;
  plural: (message: PluralMessage, count: number, values?: MessageValues) => string;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({
  store,
  messages,
  basePath,
  address,
  children,
}: {
  store: StorefrontStore;
  messages: Messages;
  basePath: string;
  address: StorefrontAddressKind;
  children: ReactNode;
}) {
  const value = useMemo<StorefrontContextValue>(
    () => ({
      store,
      messages,
      basePath,
      address,
      href: (path) => storeHref(basePath, path),
      money: (amount, currency = store.currency) => formatPrice(amount, currency, store.language),
      t: interpolate,
      plural: (message, count, values) => pluralize(store.language, message, count, values),
    }),
    [store, messages, basePath, address],
  );
  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront(): StorefrontContextValue {
  const value = useContext(StorefrontContext);
  if (!value) throw new Error('useStorefront must be used inside StorefrontProvider');
  return value;
}
