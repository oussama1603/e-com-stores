'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { storeContactSchema, type StoreDetail } from '@multistore/shared';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { SettingsCard } from '@/components/checkout-settings/SettingsCard';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { ApiError } from '@/lib/api-error';
import { applyApiErrors } from '@/lib/form-errors';

/** Public contact details, shown on the Contact page and in the storefront footer. */
export function StoreContactCard({ store }: { store: StoreDetail }) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(storeContactSchema),
    defaultValues: store.settings.contact,
  });

  const onSubmit = handleSubmit(async (contact) => {
    setFormError(null);
    try {
      await api.patch(`/api/stores/${store.id}/settings`, { contact });
      reset(contact);
      toast.success('Contact details saved');
      router.refresh();
    } catch (error) {
      // The API names fields "contact.email"; the form names them "email".
      const renamed =
        error instanceof ApiError && error.fields
          ? new ApiError(
              error.status,
              error.code,
              error.message,
              Object.fromEntries(
                Object.entries(error.fields).map(([k, v]) => [k.replace(/^contact\./, ''), v]),
              ),
            )
          : error;
      setFormError(applyApiErrors(renamed, setError, ['email', 'phone', 'address']));
    }
  });

  return (
    <form noValidate onSubmit={(e) => void onSubmit(e)}>
      <SettingsCard
        title="Contact details"
        description="Shown to customers on the Contact page and in the footer. Leave a field empty to hide it."
        footer={
          <>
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
          </>
        }
      >
        <div className="flex flex-col gap-5">
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label="Email"
              type="email"
              icon={<Mail />}
              placeholder="hello@yourstore.com"
              autoComplete="off"
              dir="ltr"
              error={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="Phone"
              type="tel"
              icon={<Phone />}
              placeholder="+1 555 0100"
              autoComplete="off"
              dir="ltr"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>
          <TextField
            label="Address"
            icon={<MapPin />}
            placeholder="Street, city, country"
            dir="auto"
            error={errors.address?.message}
            {...register('address')}
          />
        </div>
      </SettingsCard>
    </form>
  );
}
