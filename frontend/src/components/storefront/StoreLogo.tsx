import type { StorefrontStore } from '@multistore/shared';
import { cn } from '@/lib/cn';
import { headingFont } from './ui';

export function StoreLogo({ store, className }: { store: StorefrontStore; className?: string }) {
  if (store.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={store.logoUrl} alt={store.name} className={cn('h-9 w-auto', className)} />;
  }
  return (
    <span className={cn(headingFont, 'truncate text-xl font-bold tracking-tight', className)}>
      {store.name}
    </span>
  );
}
