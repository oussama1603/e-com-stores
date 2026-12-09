import { ArrowLeft, Store } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export default function StoreNotFound() {
  return (
    <EmptyState
      icon={<Store />}
      title="Store not found"
      description="This store does not exist, was deleted, or belongs to another account."
      action={
        <ButtonLink href="/stores" variant="outline" icon={<ArrowLeft className="size-4" />}>
          Back to My Stores
        </ButtonLink>
      }
    />
  );
}
