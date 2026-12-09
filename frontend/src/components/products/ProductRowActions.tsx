'use client';

import type { Product } from '@multistore/shared';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Dropdown from 'react-bootstrap/Dropdown';
import { useToast } from '@/components/providers/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/api-client';

const menuItem = 'flex items-center gap-2.5 text-sm no-underline hover:no-underline';

export function ProductRowActions({ product }: { product: Product }) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const editHref = `/stores/${product.storeId}/products/${product.id}/edit`;

  async function deleteProduct() {
    await api.delete(`/api/stores/${product.storeId}/products/${product.id}`);
    toast.success('Product deleted', `"${product.name}" was removed.`);
    setConfirming(false);
    router.refresh();
  }

  return (
    <>
      <Dropdown align="end">
        <Dropdown.Toggle
          as="button"
          className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-400 transition-colors after:hidden hover:bg-slate-100 hover:text-slate-700"
          aria-label={`Actions for ${product.name}`}
        >
          <MoreHorizontal className="size-5" />
        </Dropdown.Toggle>
        <Dropdown.Menu className="min-w-40">
          <Dropdown.Item as={Link} href={editHref} className={`${menuItem} text-slate-700`}>
            <Pencil className="size-4 text-slate-400" aria-hidden />
            Edit
          </Dropdown.Item>
          <Dropdown.Divider />
          <Dropdown.Item
            as="button"
            onClick={() => setConfirming(true)}
            className={`${menuItem} text-red-600`}
          >
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>

      <ConfirmDialog
        show={confirming}
        onHide={() => setConfirming(false)}
        title="Delete this product?"
        confirmLabel="Delete product"
        onConfirm={deleteProduct}
      >
        <span className="font-medium text-slate-900" dir="auto">
          {product.name}
        </span>{' '}
        {product.sku ? `(${product.sku}) ` : ''}and its images will be permanently deleted. Past
        orders keep their copy of the product details. This cannot be undone.
      </ConfirmDialog>
    </>
  );
}
