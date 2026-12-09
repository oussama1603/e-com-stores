'use client';

import type { StoreSummary } from '@multistore/shared';
import { TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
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
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setDeleting(true);
    setError(null);
    try {
      await api.delete(`/api/stores/${store.id}`);
      toast.success('Store deleted', `"${store.name}" and all of its data were removed.`);
      onHide();
      if (redirectTo) router.replace(redirectTo);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      show={show}
      onHide={deleting ? () => undefined : onHide}
      onExited={() => setError(null)}
      centered
      aria-labelledby={`delete-store-${store.id}`}
    >
      <div className="p-6">
        <div className="flex gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <h2 id={`delete-store-${store.id}`} className="text-lg font-semibold text-slate-900">
              Delete this store?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-medium text-slate-900" dir="auto">
                {store.name}
              </span>{' '}
              will be permanently deleted, along with{' '}
              <span className="font-medium text-slate-900">
                {plural(store.productCount, 'product')}
              </span>{' '}
              and{' '}
              <span className="font-medium text-slate-900">
                {plural(store.orderCount, 'order')}
              </span>
              . Its storefront at /store/{store.slug} will stop working. This cannot be undone.
            </p>
          </div>
        </div>

        {error ? (
          <Alert tone="error" className="mt-5">
            {error}
          </Alert>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onHide} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} loading={deleting}>
            Delete store
          </Button>
        </div>
      </div>
    </Modal>
  );
}
