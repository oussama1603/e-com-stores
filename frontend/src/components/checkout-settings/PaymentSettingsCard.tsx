'use client';

import type { StoreSettings } from '@multistore/shared';
import { Banknote, CreditCard } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { SettingsCard } from './SettingsCard';

type Payments = StoreSettings['payments'];

/** Which payment methods the checkout offers. */
export function PaymentSettingsCard({
  storeId,
  payments,
  stripeReady,
}: {
  storeId: string;
  payments: Payments;
  /** STRIPE_SECRET_KEY is set on the API. */
  stripeReady: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<Payments>(payments);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty =
    value.cashOnDelivery !== payments.cashOnDelivery || value.stripe !== payments.stripe;
  const noneOn = !value.cashOnDelivery && !value.stripe;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.put(`/api/stores/${storeId}/payment-settings`, value);
      toast.success('Payment methods saved');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const options = [
    {
      key: 'cashOnDelivery' as const,
      icon: Banknote,
      title: 'Cash on delivery',
      description: 'Customers pay the courier when the order arrives.',
      disabled: false,
      badge: null,
    },
    {
      key: 'stripe' as const,
      icon: CreditCard,
      title: 'Card payments (Stripe)',
      description: stripeReady
        ? 'Customers pay by card on a secure Stripe page. The order is marked paid once Stripe confirms it.'
        : 'Not set up on this server. Add STRIPE_SECRET_KEY (a test key) to backend/.env and restart the API.',
      disabled: !stripeReady,
      badge: <Badge tone="brand">Test mode</Badge>,
    },
  ];

  return (
    <SettingsCard
      title="Payment methods"
      description="What customers can choose at checkout. Turn on at least one."
      footer={
        <>
          <Button variant="outline" disabled={!dirty || saving} onClick={() => setValue(payments)}>
            Discard changes
          </Button>
          <Button loading={saving} disabled={!dirty || noneOn} onClick={() => void save()}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        {noneOn ? <Alert tone="warning">Turn on at least one payment method.</Alert> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map(({ key, icon: Icon, title, description, disabled, badge }) => {
            const checked = value[key];
            return (
              <label
                key={key}
                className={cn(
                  'flex gap-3 rounded-lg border p-4 transition-colors duration-150',
                  disabled
                    ? 'cursor-not-allowed border-slate-200 bg-slate-50/60 opacity-75'
                    : 'cursor-pointer',
                  !disabled &&
                    (checked
                      ? 'border-violet-500 bg-violet-50/60 ring-1 ring-violet-500'
                      : 'border-slate-200 hover:border-slate-300'),
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={(e) => setValue((v) => ({ ...v, [key]: e.target.checked }))}
                  className="mt-0.5 size-4 accent-violet-600"
                />
                <Icon className="mt-0.5 size-5 shrink-0 text-violet-600" aria-hidden />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                    {title}
                    {badge}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </SettingsCard>
  );
}
