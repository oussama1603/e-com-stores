'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, type ReactNode } from 'react';

/**
 * Animates page content when the route changes: the old page fades out
 * quickly and the new one fades in with a small rise (styles in
 * globals.css). Keyed by pathname, so filter and search changes in the query
 * string do not animate. Browsers without the View Transitions API simply
 * swap the content.
 */
export function PageTransition({
  children,
  kind = 'page',
}: {
  children: ReactNode;
  /** "store" uses the storefront's longer, more expressive transition. */
  kind?: 'page' | 'store';
}) {
  const pathname = usePathname();
  const name = kind === 'store' ? 'store-page' : 'page';
  return (
    <ViewTransition
      key={pathname}
      name="page-content"
      share={name}
      enter={name}
      exit={name}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
