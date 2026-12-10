'use client';

import { MAX_CART_LINES, MAX_LINE_QUANTITY } from '@multistore/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/** A cart line kept in the browser. Prices are always re-checked by the API. */
export interface CartLine {
  productId: string;
  quantity: number;
  /** Shown while the cart is being priced; never trusted for totals. */
  name: string;
  slug: string;
  imageUrl: string | null;
}

interface CartContextValue {
  lines: CartLine[];
  /** False until the cart has been read from storage. */
  ready: boolean;
  count: number;
  add: (line: Omit<CartLine, 'quantity'>, quantity: number, max: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readCart(key: string): CartLine[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (l): l is CartLine =>
          typeof l === 'object' &&
          l !== null &&
          typeof l.productId === 'string' &&
          Number.isInteger(l.quantity) &&
          l.quantity > 0,
      )
      .map((l) => ({ ...l, quantity: Math.min(l.quantity, MAX_LINE_QUANTITY) }))
      .slice(0, MAX_CART_LINES);
  } catch {
    return [];
  }
}

/** One cart per store, saved in localStorage and kept in sync across tabs. */
export function CartProvider({ storeId, children }: { storeId: string; children: ReactNode }) {
  const key = `ms-cart:${storeId}`;
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // localStorage only exists in the browser: reading it during render would make the
    // server and browser HTML differ, so the saved cart is loaded after the page loads.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLines(readCart(key));
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) setLines(readCart(key));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  const update = useCallback(
    (next: (current: CartLine[]) => CartLine[]) => {
      setLines((current) => {
        const result = next(current);
        try {
          window.localStorage.setItem(key, JSON.stringify(result));
        } catch {
          // Storage full or disabled: the cart still works for this page view.
        }
        return result;
      });
    },
    [key],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      ready,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      add: (line, quantity, max) =>
        update((current) => {
          const limit = Math.min(max, MAX_LINE_QUANTITY);
          const existing = current.find((l) => l.productId === line.productId);
          if (existing) {
            return current.map((l) =>
              l.productId === line.productId
                ? { ...l, ...line, quantity: Math.min(l.quantity + quantity, limit) }
                : l,
            );
          }
          if (current.length >= MAX_CART_LINES) return current;
          return [...current, { ...line, quantity: Math.min(quantity, limit) }];
        }),
      setQuantity: (productId, quantity) =>
        update((current) =>
          current.map((l) =>
            l.productId === productId
              ? { ...l, quantity: Math.max(1, Math.min(quantity, MAX_LINE_QUANTITY)) }
              : l,
          ),
        ),
      remove: (productId) => update((current) => current.filter((l) => l.productId !== productId)),
      clear: () => update(() => []),
    }),
    [lines, ready, update],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
