'use client';

import { ArrowLeft, PackageX } from 'lucide-react';
import { useParams } from 'next/navigation';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export default function ProductNotFound() {
  const { storeId } = useParams<{ storeId: string }>();
  return (
    <EmptyState
      icon={<PackageX />}
      title="Product not found"
      description="This product does not exist or was deleted."
      action={
        <ButtonLink
          href={`/stores/${storeId}/products`}
          variant="outline"
          icon={<ArrowLeft className="size-4" />}
        >
          Back to products
        </ButtonLink>
      }
    />
  );
}
