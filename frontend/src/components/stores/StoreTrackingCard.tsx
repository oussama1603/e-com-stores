'use client';

import { metaPixelIdSchema, type StoreDetail } from '@multistore/shared';
import { Target } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { SettingsCard } from '@/components/checkout-settings/SettingsCard';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { ApiError } from '@/lib/api-error';

/** The store's Meta Pixel: the ID, and what it measures. */
export function StoreTrackingCard({ store }: { store: StoreDetail }) {
  const router = useRouter();
  const toast = useToast();
  const saved = store.settings.tracking.metaPixelId ?? '';
  const [value, setValue] = useState(saved);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = value.trim() !== saved;

  const save = async (next: string) => {
    const parsed = metaPixelIdSchema.safeParse(next);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    setFormError(null);
    setSaving(true);
    try {
      await api.patch(`/api/stores/${store.id}/settings`, {
        tracking: { metaPixelId: parsed.data },
      });
      setValue(parsed.data ?? '');
      toast.success(parsed.data ? 'Meta Pixel saved' : 'Meta Pixel removed');
      router.refresh();
    } catch (err) {
      const field = err instanceof ApiError ? err.fields?.['tracking.metaPixelId']?.[0] : undefined;
      if (field) setError(field);
      else setFormError(err instanceof ApiError ? err.message : 'The pixel could not be saved');
    } finally {
      setSaving(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save(value);
  };

  return (
    <form noValidate onSubmit={onSubmit}>
      <SettingsCard
        title="Meta Pixel"
        description="Measures your Facebook and Instagram ads. Shoppers are asked for consent first; the pixel loads only after they accept."
        footer={
          <>
            {saved ? (
              <Button variant="outline" disabled={saving} onClick={() => void save('')}>
                Remove pixel
              </Button>
            ) : null}
            <Button type="submit" loading={saving} disabled={!dirty}>
              Save
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <TextField
            label="Pixel ID"
            placeholder="123456789012345"
            inputMode="numeric"
            dir="ltr"
            icon={<Target />}
            hint="In Meta Events Manager, open Data sources and copy the ID shown under your pixel's name."
            value={value}
            error={error}
            onChange={(e) => setValue(e.target.value)}
          />
          <div className="text-sm text-slate-600">
            <p className="font-medium text-slate-900">Sent to Meta automatically</p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {[
                ['PageView', 'every page'],
                ['ViewContent', 'a product page is opened'],
                ['Search', 'a shopper searches'],
                ['AddToCart', 'a product is added to the cart'],
                ['InitiateCheckout', 'checkout is opened'],
                ['Purchase', 'an order is placed, with its total'],
              ].map(([event, when]) => (
                <li key={event}>
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                    {event}
                  </code>{' '}
                  {when}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">
              Names, phone numbers and addresses of your customers are never sent.
            </p>
          </div>
        </div>
      </SettingsCard>
    </form>
  );
}
