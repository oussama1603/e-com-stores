'use client';

import type { AdminOrder, OrderStatus } from '@multistore/shared';
import { Ban, CheckCircle2, PackageCheck, Truck, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { ORDER_STATUS_LABELS } from './OrderBadges';

const ACTIONS: Partial<Record<OrderStatus, { label: string; icon: ReactNode }>> = {
  PAID: { label: 'Mark as paid', icon: <Wallet className="size-4" /> },
  SHIPPED: { label: 'Mark as shipped', icon: <Truck className="size-4" /> },
  DELIVERED: { label: 'Mark as delivered', icon: <PackageCheck className="size-4" /> },
};

/** Buttons for the statuses this order can move to next. Cancelling asks first. */
export function OrderStatusActions({ storeId, order }: { storeId: string; order: AdminOrder }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function change(status: OrderStatus) {
    await api.patch(`/api/stores/${storeId}/orders/${order.id}/status`, { status });
    toast.success(
      `Order #${order.orderNumber} ${ORDER_STATUS_LABELS[status].toLowerCase()}`,
      status === 'CANCELLED' ? 'The items were put back in stock.' : undefined,
    );
    router.refresh();
  }

  async function run(status: OrderStatus) {
    setBusy(status);
    try {
      await change(status);
    } catch (err) {
      toast.error('Could not update the order', errorMessage(err));
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  if (order.nextStatuses.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <CheckCircle2 className="size-4" aria-hidden />
        {order.status === 'DELIVERED'
          ? 'This order is complete.'
          : 'This order was cancelled. Nothing more to do.'}
      </p>
    );
  }

  const paidByCard =
    order.paymentMethod === 'CARD' && order.payments.some((p) => p.status === 'SUCCEEDED');

  return (
    <div className="flex flex-wrap items-center gap-2">
      {order.nextStatuses
        .filter((s) => s !== 'CANCELLED')
        .map((status) => {
          const action = ACTIONS[status]!;
          return (
            <Button
              key={status}
              variant={status === order.nextStatuses[0] ? 'primary' : 'outline'}
              icon={action.icon}
              loading={busy === status}
              disabled={busy !== null}
              onClick={() => void run(status)}
            >
              {action.label}
            </Button>
          );
        })}
      {order.nextStatuses.includes('CANCELLED') ? (
        <Button
          variant="ghost"
          icon={<Ban className="size-4" />}
          disabled={busy !== null}
          onClick={() => setConfirmCancel(true)}
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
        >
          Cancel order
        </Button>
      ) : null}

      <ConfirmDialog
        show={confirmCancel}
        onHide={() => setConfirmCancel(false)}
        title={`Cancel order #${order.orderNumber}?`}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        onConfirm={async () => {
          await change('CANCELLED');
          setConfirmCancel(false);
        }}
      >
        <p className="mb-2">
          The order is marked cancelled and its {order.itemCount === 1 ? 'item goes' : 'items go'}{' '}
          back in stock. This cannot be undone.
        </p>
        {paidByCard ? (
          <p className="mb-0 font-medium text-slate-800">
            The customer already paid by card. Refund the payment in your Stripe dashboard:
            cancelling here does not send money back.
          </p>
        ) : null}
        {order.paymentMethod === 'CARD' && !paidByCard ? (
          <p className="mb-0">
            The customer&apos;s payment page is closed, so they cannot pay it any more.
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
