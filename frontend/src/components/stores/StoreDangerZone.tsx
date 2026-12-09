'use client';

import type { StoreSummary } from '@multistore/shared';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { DeleteStoreDialog } from './DeleteStoreDialog';

export function StoreDangerZone({ store }: { store: StoreSummary }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="rounded-xl border border-red-200 bg-white shadow-card">
      <div className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Delete store</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Permanently removes the store, its products, categories, images and orders. The
            storefront stops working immediately.
          </p>
        </div>
        <Button
          variant="danger"
          className="shrink-0"
          icon={<Trash2 className="size-4" />}
          onClick={() => setConfirming(true)}
        >
          Delete store
        </Button>
      </div>
      <DeleteStoreDialog
        store={store}
        show={confirming}
        onHide={() => setConfirming(false)}
        redirectTo="/stores"
      />
    </section>
  );
}
