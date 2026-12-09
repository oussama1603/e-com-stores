import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LanguageBadge, StoreStatusBadge } from '@/components/stores/StoreBadges';
import { StoreTabs } from '@/components/stores/StoreTabs';
import { getStore } from '@/lib/stores';

export async function generateMetadata({ params }: { params: Promise<{ storeId: string }> }) {
  const store = await getStore((await params).storeId);
  return { title: { default: store.name, template: `%s | ${store.name} | Multistore` } };
}

export default async function StoreLayout({
  params,
  children,
}: {
  params: Promise<{ storeId: string }>;
  children: ReactNode;
}) {
  const store = await getStore((await params).storeId);

  return (
    <>
      <Link
        href="/stores"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 no-underline hover:text-slate-800 hover:no-underline"
      >
        <ChevronLeft className="size-4" aria-hidden />
        My Stores
      </Link>

      <header className="mb-6 border-b border-slate-200">
        <div className="flex flex-col gap-4 pb-4 sm:flex-row sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-lg font-semibold text-white">
            {store.name.trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className="truncate text-2xl font-semibold tracking-tight text-slate-900"
                dir="auto"
              >
                {store.name}
              </h1>
              <StoreStatusBadge status={store.status} />
              <LanguageBadge language={store.language} />
            </div>
            <p className="mt-1 text-sm text-slate-500">/store/{store.slug}</p>
          </div>
        </div>
        <StoreTabs storeId={store.id} />
      </header>

      {children}
    </>
  );
}
