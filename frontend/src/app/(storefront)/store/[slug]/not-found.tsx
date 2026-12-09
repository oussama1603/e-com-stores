'use client';

import { ArrowLeft, SearchX } from 'lucide-react';
import Link from 'next/link';
import { useStorefront } from '@/components/storefront/StorefrontProvider';
import { container, headingFont, sfButton } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';

export default function StoreNotFound() {
  const { messages, href } = useStorefront();
  return (
    <div className={cn(container, 'flex flex-col items-center py-24 text-center')}>
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-(--sf-primary-soft) text-(--sf-primary)">
        <SearchX className="size-7" aria-hidden />
      </div>
      <h1 className={cn(headingFont, 'text-2xl font-semibold')}>{messages.common.notFoundTitle}</h1>
      <p className="mt-2 max-w-sm text-(--sf-muted)">{messages.common.notFoundBody}</p>
      <Link href={href('/')} className={sfButton({ variant: 'outline' }, 'mt-6')}>
        <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden />
        {messages.common.backHome}
      </Link>
    </div>
  );
}
