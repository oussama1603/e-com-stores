'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  shippingMethodInputSchema,
  type ShippingMethod,
  type ShippingMethodInput,
} from '@multistore/shared';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Truck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { formatMoney } from '@/lib/format';
import { applyApiErrors } from '@/lib/form-errors';
import { stagger } from '@/lib/motion';
import { SettingsCard } from './SettingsCard';

type FormInput = z.input<typeof shippingMethodInputSchema>;

const FIELDS = ['name', 'description', 'price', 'minDays', 'maxDays', 'isActive'] as const;

function MethodDialog({
  storeId,
  currency,
  method,
  show,
  onHide,
}: {
  storeId: string;
  currency: string;
  /** Null to add a new method. */
  method: ShippingMethod | null;
  show: boolean;
  onHide: () => void;
}) {
  const titleId = useId();
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, ShippingMethodInput>({
    resolver: zodResolver(shippingMethodInputSchema),
    defaultValues: {
      name: method?.name ?? '',
      description: method?.description ?? '',
      price: method?.price ?? 0,
      minDays: method?.minDays ?? null,
      maxDays: method?.maxDays ?? null,
      isActive: method?.isActive ?? true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (method) await api.put(`/api/stores/${storeId}/shipping-methods/${method.id}`, values);
      else await api.post(`/api/stores/${storeId}/shipping-methods`, values);
      toast.success(method ? 'Shipping method saved' : 'Shipping method added');
      router.refresh();
      onHide();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, FIELDS));
    }
  });

  const numberOptions = { setValueAs: (v: string) => (v === '' ? null : Number(v)) };

  return (
    <Modal
      show={show}
      onHide={isSubmitting ? () => undefined : onHide}
      centered
      aria-labelledby={titleId}
    >
      <form noValidate onSubmit={(e) => void onSubmit(e)}>
        <div className="flex flex-col gap-5 p-6">
          <h2 id={titleId} className="text-lg font-semibold text-slate-900">
            {method ? 'Edit shipping method' : 'Add shipping method'}
          </h2>
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <TextField
            label="Name"
            placeholder="Standard delivery"
            dir="auto"
            error={errors.name?.message}
            hint="Shown to customers at checkout, in the store's language."
            {...register('name')}
          />
          <TextField
            label="Description (optional)"
            dir="auto"
            error={errors.description?.message}
            {...register('description')}
          />
          <TextField
            label={`Price (${currency})`}
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            error={errors.price?.message}
            hint="0 shows as Free."
            {...register('price', { valueAsNumber: true })}
          />
          <div className="grid grid-cols-2 gap-4">
            <TextField
              label="Delivery from (days)"
              type="number"
              min="0"
              error={errors.minDays?.message}
              {...register('minDays', numberOptions)}
            />
            <TextField
              label="To (days)"
              type="number"
              min="0"
              error={errors.maxDays?.message}
              hint="Leave both empty to hide the estimate."
              {...register('maxDays', numberOptions)}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="size-4 accent-violet-600" {...register('isActive')} />
            Offer this method at checkout
          </label>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:justify-end">
          <Button variant="outline" disabled={isSubmitting} onClick={onHide}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {method ? 'Save changes' : 'Add method'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** The store's shipping methods: add, edit, reorder, turn off and delete. */
export function ShippingMethodsCard({
  storeId,
  currency,
  methods,
}: {
  storeId: string;
  currency: string;
  methods: ShippingMethod[];
}) {
  const router = useRouter();
  const toast = useToast();
  // A fresh key per opening resets the dialog's form to the chosen method.
  const [dialog, setDialog] = useState<{ key: number; method: ShippingMethod | null } | null>(null);
  const [deleting, setDeleting] = useState<ShippingMethod | null>(null);
  const [moving, setMoving] = useState(false);
  const activeCount = methods.filter((m) => m.isActive).length;

  const move = async (index: number, delta: -1 | 1) => {
    const ids = methods.map((m) => m.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + delta, 0, id!);
    setMoving(true);
    try {
      await api.put(`/api/stores/${storeId}/shipping-methods/order`, { ids });
      router.refresh();
    } catch (error) {
      toast.error('Could not change the order', errorMessage(error));
    } finally {
      setMoving(false);
    }
  };

  return (
    <SettingsCard
      title="Shipping methods"
      description="Customers choose one at checkout. Its price is added to the order."
      action={
        <Button
          size="sm"
          icon={<Plus className="size-4" />}
          onClick={() => setDialog({ key: Date.now(), method: null })}
        >
          Add method
        </Button>
      }
    >
      {methods.length === 0 ? (
        <EmptyState
          icon={<Truck />}
          title="No shipping methods"
          description="Add at least one, or customers cannot check out."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {activeCount === 0 ? (
            <Alert tone="warning">Every method is turned off, so customers cannot check out.</Alert>
          ) : null}
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {methods.map((method, index) => (
              <li
                key={method.id}
                style={stagger(index)}
                className="enter-up flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-900" dir="auto">
                      {method.name}
                    </span>
                    {method.isActive ? null : <Badge>Off</Badge>}
                  </div>
                  <p className="text-sm text-slate-500" dir="auto">
                    {[
                      method.minDays !== null && method.maxDays !== null
                        ? `${method.minDays} to ${method.maxDays} days`
                        : null,
                      method.description || null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No delivery estimate'}
                  </p>
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  {method.price === 0 ? 'Free' : formatMoney(method.price, currency)}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Move ${method.name} up`}
                    disabled={index === 0 || moving}
                    onClick={() => void move(index, -1)}
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Move ${method.name} down`}
                    disabled={index === methods.length - 1 || moving}
                    onClick={() => void move(index, 1)}
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${method.name}`}
                    onClick={() => setDialog({ key: Date.now(), method })}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${method.name}`}
                    onClick={() => setDeleting(method)}
                  >
                    <Trash2 className="size-4 text-red-600" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {dialog ? (
        <MethodDialog
          key={dialog.key}
          storeId={storeId}
          currency={currency}
          method={dialog.method}
          show
          onHide={() => setDialog(null)}
        />
      ) : null}

      <ConfirmDialog
        show={deleting !== null}
        onHide={() => setDeleting(null)}
        title="Delete shipping method?"
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          await api.delete(`/api/stores/${storeId}/shipping-methods/${deleting.id}`);
          setDeleting(null);
          toast.success('Shipping method deleted');
          router.refresh();
        }}
      >
        <span dir="auto">{deleting?.name}</span> will no longer be offered. Past orders keep the
        method&apos;s name and price.
      </ConfirmDialog>
    </SettingsCard>
  );
}
