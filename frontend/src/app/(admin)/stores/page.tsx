import { Plus, Store } from 'lucide-react';
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';

export const metadata: Metadata = { title: 'My Stores' };

export default function StoresPage() {
  return (
    <>
      <PageHeader title="My Stores" description="Every store you own, in one place." />
      {/* Replaced by the store list in the stores stage. */}
      <EmptyState
        icon={<Store />}
        title="Store management is coming next"
        description="Your stores will be listed here with search, filters and quick actions."
        action={
          <ButtonLink href="/stores/new" icon={<Plus className="size-4" />}>
            Create store
          </ButtonLink>
        }
      />
    </>
  );
}
