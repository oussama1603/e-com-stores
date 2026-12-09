'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  createCustomerPasswordSchema,
  createCustomerProfileSchema,
  type CustomerPasswordInput,
  type CustomerProfileInput,
  type StorefrontCustomer,
} from '@multistore/shared';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { accountClient } from '@/lib/storefront-client';
import { useStorefront } from '../StorefrontProvider';
import { headingFont, sfButton, sfCard, sfInput } from '../ui';
import { FormField, FormNotice } from './FormField';

type Notice = { tone: 'error' | 'success'; text: string } | null;

function Panel({
  title,
  index,
  notice,
  onSubmit,
  submitting,
  children,
}: {
  title: string;
  index: number;
  notice: Notice;
  onSubmit: () => void;
  submitting: boolean;
  children: ReactNode;
}) {
  const { messages } = useStorefront();
  const m = messages.account;
  return (
    <form
      noValidate
      onSubmit={onSubmit}
      style={stagger(index)}
      className={cn(sfCard, 'enter-up space-y-4 p-5 sm:p-6')}
    >
      <h2 className={cn(headingFont, 'text-lg font-semibold')}>{title}</h2>
      {notice && <FormNotice tone={notice.tone}>{notice.text}</FormNotice>}
      {children}
      <button type="submit" disabled={submitting} className={sfButton()}>
        {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {submitting ? m.saving : m.save}
      </button>
    </form>
  );
}

function ProfileForm({ customer }: { customer: StorefrontCustomer }) {
  const { store, messages } = useStorefront();
  const m = messages.account;
  const router = useRouter();
  const [notice, setNotice] = useState<Notice>(null);
  const schema = useMemo(
    () => createCustomerProfileSchema(messages.validation),
    [messages.validation],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, CustomerProfileInput>({
    resolver: zodResolver(schema),
    defaultValues: { name: customer.name, phone: customer.phone ?? '' },
  });

  const onSubmit = async (values: CustomerProfileInput) => {
    setNotice(null);
    try {
      await accountClient.updateProfile(store.slug, values);
      setNotice({ tone: 'success', text: m.profileSaved });
      router.refresh();
    } catch {
      setNotice({ tone: 'error', text: m.error });
    }
  };

  return (
    <Panel
      title={m.profile}
      index={0}
      notice={notice}
      onSubmit={handleSubmit(onSubmit)}
      submitting={isSubmitting}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="profile-name"
          label={m.name}
          autoComplete="name"
          registration={register('name')}
          error={errors.name}
        />
        <FormField
          id="profile-phone"
          label={m.phoneOptional}
          type="tel"
          autoComplete="tel"
          dir="ltr"
          registration={register('phone')}
          error={errors.phone}
        />
        <div className="sm:col-span-2">
          <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium">
            {m.email}
          </label>
          <input
            id="profile-email"
            value={customer.email}
            readOnly
            dir="ltr"
            className={cn(sfInput, 'text-start text-(--sf-muted)')}
          />
        </div>
      </div>
    </Panel>
  );
}

function PasswordForm() {
  const { store, messages } = useStorefront();
  const m = messages.account;
  const [notice, setNotice] = useState<Notice>(null);
  const schema = useMemo(
    () => createCustomerPasswordSchema(messages.validation),
    [messages.validation],
  );
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, CustomerPasswordInput>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = async (values: CustomerPasswordInput) => {
    setNotice(null);
    try {
      await accountClient.changePassword(store.slug, values);
      reset();
      setNotice({ tone: 'success', text: m.passwordChanged });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'WRONG_PASSWORD') {
        setError(
          'currentPassword',
          { type: 'server', message: m.wrongPassword },
          { shouldFocus: true },
        );
      } else if (error instanceof ApiError && error.code === 'TOO_MANY_REQUESTS') {
        setNotice({ tone: 'error', text: m.tooManyAttempts });
      } else {
        setNotice({ tone: 'error', text: m.error });
      }
    }
  };

  return (
    <Panel
      title={m.changePassword}
      index={1}
      notice={notice}
      onSubmit={handleSubmit(onSubmit)}
      submitting={isSubmitting}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="password-current"
          label={m.currentPassword}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          registration={register('currentPassword')}
          error={errors.currentPassword}
        />
        <FormField
          id="password-new"
          label={m.newPassword}
          type="password"
          autoComplete="new-password"
          dir="ltr"
          hint={m.passwordHint}
          registration={register('newPassword')}
          error={errors.newPassword}
        />
      </div>
    </Panel>
  );
}

export function ProfileForms({ customer }: { customer: StorefrontCustomer }) {
  return (
    <div className="space-y-6">
      <ProfileForm customer={customer} />
      <PasswordForm />
    </div>
  );
}
