import { ChevronLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateStoreForm } from '@/components/stores/CreateStoreForm';
import { PageHeader } from '@/components/ui/PageHeader';
import { getStorefrontConfig } from '@/lib/storefront';

export const metadata: Metadata = { title: 'Create store' };

export default function NewStorePage() {
  const { rootDomain } = getStorefrontConfig();

  return (
    <>
      <Link
        href="/stores"
        className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 no-underline hover:text-slate-800 hover:no-underline"
      >
        <ChevronLeft className="size-4" aria-hidden />
        My Stores
      </Link>
      <PageHeader
        title="Create a store"
        description="Pick a name and a language. Your storefront is ready the moment you create it."
      />
      <CreateStoreForm rootDomain={rootDomain} />
    </>
  );
}
