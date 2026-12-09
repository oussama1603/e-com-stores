import { interpolate, type Messages, type StorefrontStore } from '@multistore/shared';
import { Store } from 'lucide-react';
import { cn } from '@/lib/cn';
import { StoreLogo } from './StoreLogo';
import { headingFont } from './ui';

/** Shown instead of the store while its owner has it set to inactive. */
export function ClosedStore({ store, messages }: { store: StorefrontStore; messages: Messages }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <StoreLogo store={store} className="mb-10" />
      <div className="mb-6 flex size-14 items-center justify-center rounded-full bg-(--sf-primary-soft) text-(--sf-primary)">
        <Store className="size-7" aria-hidden />
      </div>
      <h1 className={cn(headingFont, 'text-2xl font-semibold tracking-tight')}>
        {messages.offline.title}
      </h1>
      <p className="mt-3 max-w-md text-(--sf-muted)">
        {interpolate(messages.offline.body, { store: store.name })}
      </p>
    </main>
  );
}
