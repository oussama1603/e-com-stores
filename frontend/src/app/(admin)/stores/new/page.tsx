import type { ApiSuccess, DesignCapabilities, SheetCapabilities } from '@multistore/shared';
import { ChevronLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CreateStoreForm } from '@/components/stores/CreateStoreForm';
import { PageHeader } from '@/components/ui/PageHeader';
import { serverFetch } from '@/lib/server-api';
import { getStorefrontConfig } from '@/lib/storefront';

export const metadata: Metadata = { title: 'Create store' };

export default async function NewStorePage() {
  const { rootDomain } = getStorefrontConfig();
  // Without it the form still works: it just offers the default template only.
  const capabilities = await serverFetch<ApiSuccess<DesignCapabilities>>(
    '/api/stores/design-capabilities',
  )
    .then((r) => r.data)
    .catch(() => ({ ai: false, provider: 'none', url: false, figma: false, banner: false }));
  const sheets = await serverFetch<ApiSuccess<SheetCapabilities>>('/api/stores/sheet-capabilities')
    .then((r) => r.data)
    .catch(() => ({ available: false, serviceAccountEmail: null }));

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
      <CreateStoreForm rootDomain={rootDomain} capabilities={capabilities} sheets={sheets} />
    </>
  );
}
