import type { OrderAddress, OrderStatus, PaymentStatus } from '@multistore/shared';
import { Banknote, CreditCard } from 'lucide-react';
import { cn } from '@/lib/cn';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  PAID: 'Paid',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const STATUS_TONES: Record<OrderStatus, { badge: string; dot: string }> = {
  PENDING: { badge: 'bg-amber-50 text-amber-800 ring-amber-600/20', dot: 'bg-amber-500' },
  PAID: { badge: 'bg-violet-50 text-violet-700 ring-violet-600/20', dot: 'bg-violet-600' },
  SHIPPED: { badge: 'bg-sky-50 text-sky-700 ring-sky-600/20', dot: 'bg-sky-500' },
  DELIVERED: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  CANCELLED: { badge: 'bg-slate-100 text-slate-600 ring-slate-500/20', dot: 'bg-slate-400' },
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const tone = STATUS_TONES[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        tone.badge,
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', tone.dot)} />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentMethodLabel({
  method,
  className,
}: {
  method: 'CASH_ON_DELIVERY' | 'CARD';
  className?: string;
}) {
  const Icon = method === 'CARD' ? CreditCard : Banknote;
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <Icon className="size-4 text-slate-400" aria-hidden />
      {method === 'CARD' ? 'Card' : 'Cash on delivery'}
    </span>
  );
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Waiting for payment',
  SUCCEEDED: 'Paid',
  FAILED: 'Failed',
  EXPIRED: 'Expired',
};

/** Address lines in display order, without empty parts. */
export function addressLines(address: OrderAddress): string[] {
  const cityLine = [address.postalCode, address.city].filter(Boolean).join(' ');
  return [
    address.line1,
    address.line2,
    cityLine,
    address.region,
    address.wilaya,
    address.country,
  ].filter((line): line is string => Boolean(line && line.trim()));
}
