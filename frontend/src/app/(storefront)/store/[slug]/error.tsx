'use client';

import { RefreshCw, TriangleAlert } from 'lucide-react';
import { useStorefront } from '@/components/storefront/StorefrontProvider';
import { container, headingFont, sfButton } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  const { messages } = useStorefront();
  return (
    <div className={cn(container, 'flex flex-col items-center py-24 text-center')}>
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <TriangleAlert className="size-7" aria-hidden />
      </div>
      <h1 className={cn(headingFont, 'text-xl font-semibold')}>{messages.common.errorTitle}</h1>
      <p className="mt-2 max-w-sm text-(--sf-muted)">{messages.common.errorBody}</p>
      <button type="button" onClick={reset} className={sfButton({ variant: 'outline' }, 'mt-6')}>
        <RefreshCw className="size-4" aria-hidden />
        {messages.common.retry}
      </button>
    </div>
  );
}
