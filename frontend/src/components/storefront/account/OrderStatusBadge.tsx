import type { Messages, OrderStatus } from '@multistore/shared';
import { cn } from '@/lib/cn';

const TONES: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  PAID: 'bg-sky-50 text-sky-700 ring-sky-200',
  SHIPPED: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  CANCELLED: 'bg-neutral-100 text-neutral-600 ring-neutral-200',
};

export function OrderStatusBadge({
  status,
  messages,
}: {
  status: OrderStatus;
  messages: Messages;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        TONES[status],
      )}
    >
      {messages.account.status[status]}
    </span>
  );
}
