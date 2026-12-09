'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  languageSchema,
  storeNameSchema,
  storeStatusSchema,
  SUPPORTED_LANGUAGES,
  type StoreStatus,
  type StoreSummary,
} from '@multistore/shared';
import { Store as StoreIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { applyApiErrors } from '@/lib/form-errors';

const settingsSchema = z.object({
  name: storeNameSchema,
  language: languageSchema,
  status: storeStatusSchema,
});

const STATUS_OPTIONS: { value: StoreStatus; title: string; description: string }[] = [
  {
    value: 'ACTIVE',
    title: 'Active',
    description: 'The storefront is open and customers can place orders.',
  },
  {
    value: 'INACTIVE',
    title: 'Inactive',
    description: 'The storefront is closed. You can keep editing products.',
  },
];

export function StoreSettingsForm({ store }: { store: StoreSummary }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: { name: store.name, language: store.language, status: store.status },
  });

  const selectedStatus = watch('status');
  const languageChanged = watch('language') !== store.language;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await api.patch(`/api/stores/${store.id}`, values);
      reset(values);
      toast.success('Settings saved');
      router.refresh();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['name', 'language', 'status']));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => void onSubmit(e)}
      className="rounded-xl border border-slate-200 bg-white shadow-card"
    >
      <div className="border-b border-slate-100 px-6 py-5">
        <h2 className="text-base font-semibold text-slate-900">General</h2>
        <p className="mt-1 text-sm text-slate-500">
          The store&apos;s name, storefront language and availability.
        </p>
      </div>

      <div className="flex flex-col gap-6 px-6 py-6">
        {formError ? <Alert tone="error">{formError}</Alert> : null}

        <div className="grid gap-6 md:grid-cols-2">
          <TextField
            label="Store name"
            icon={<StoreIcon />}
            error={errors.name?.message}
            hint={`Renaming keeps the storefront URL /store/${store.slug}.`}
            dir="auto"
            {...register('name')}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="store-language" className="text-sm font-medium text-slate-700">
              Storefront language
            </label>
            <Select id="store-language" {...register('language')}>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </Select>
            <p className={cn('text-sm', languageChanged ? 'text-violet-700' : 'text-slate-500')}>
              {languageChanged
                ? 'The storefront text will switch to this language when you save.'
                : 'All storefront text is shown in this language.'}
            </p>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Status</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {STATUS_OPTIONS.map((option) => {
              const checked = selectedStatus === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    'flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors duration-150',
                    checked
                      ? 'border-violet-500 bg-violet-50/60 ring-1 ring-violet-500'
                      : 'border-slate-200 hover:border-slate-300',
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    className="mt-0.5 size-4 accent-violet-600"
                    {...register('status')}
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">{option.title}</span>
                    <span className="mt-0.5 block text-sm text-slate-500">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          disabled={!isDirty || isSubmitting}
          onClick={() => {
            reset();
            setFormError(null);
          }}
        >
          Discard changes
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
