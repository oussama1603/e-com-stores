'use client';

import type { StoreSummary } from '@multistore/shared';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/providers/ToastProvider';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/api-client';
import { plural } from '@/lib/format';

/**
 * Confirms and performs a store deletion. After deleting, the user goes to
 * `redirectTo` if given (e.g. from the store's own pages), otherwise the
 * current page is refreshed.
 */
export function DeleteStoreDialog({
  store,
  show,
  onHide,
  redirectTo,
}: {
  store: StoreSummary;
  show: boolean;
  onHide: () => void;
  redirectTo?: string;
}) {
  const router = useRouter();
  const toast = useToast();

  async function deleteStore() {
    await api.delete(`/api/stores/${store.id}`);
    toast.success('Store deleted', `"${store.name}" and all of its data were removed.`);
    onHide();
    if (redirectTo) router.replace(redirectTo);
    router.refresh();
  }

  return (
    <ConfirmDialog
      show={show}
      onHide={onHide}
      title="Delete this store?"
      confirmLabel="Delete store"
      onConfirm={deleteStore}
    >
      <span className="font-medium text-slate-900" dir="auto">
        {store.name}
      </span>{' '}
      will be permanently deleted, along with{' '}
      <span className="font-medium text-slate-900">{plural(store.productCount, 'product')}</span>{' '}
      and <span className="font-medium text-slate-900">{plural(store.orderCount, 'order')}</span>.
      Its storefront at /store/{store.slug} will stop working. This cannot be undone.
    </ConfirmDialog>
  );
}
