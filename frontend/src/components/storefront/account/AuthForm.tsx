'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { createCustomerLoginSchema, createCustomerRegisterSchema } from '@multistore/shared';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import type { z } from 'zod';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { accountClient } from '@/lib/storefront-client';
import { useStorefront } from '../StorefrontProvider';
import { headingFont, sfButton, sfCard } from '../ui';
import { FormField, FormNotice } from './FormField';

type Mode = 'login' | 'register';

/** Sign-in and sign-up for a store's customers. `next` is a path inside the store. */
export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const { store, messages, href, t } = useStorefront();
  const m = messages.account;
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      mode === 'register'
        ? createCustomerRegisterSchema(messages.validation)
        : createCustomerLoginSchema(messages.validation),
    [mode, messages.validation],
  );
  type Input = z.input<ReturnType<typeof createCustomerRegisterSchema>>;
  type Output = z.output<ReturnType<typeof createCustomerRegisterSchema>>;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Input, unknown, Output>({
    // Sign-in checks only email and password; the name and phone fields are not shown.
    resolver: zodResolver(schema) as unknown as Resolver<Input, unknown, Output>,
    defaultValues: { name: '', email: '', phone: '', password: '' },
  });

  const onSubmit = async (values: Output) => {
    setFormError(null);
    try {
      if (mode === 'register') await accountClient.register(store.slug, values);
      else
        await accountClient.login(store.slug, { email: values.email, password: values.password });
      router.replace(href(next));
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') {
        setError('email', { type: 'server', message: m.emailTaken }, { shouldFocus: true });
      } else if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') {
        setFormError(m.invalidCredentials);
      } else if (error instanceof ApiError && error.code === 'TOO_MANY_REQUESTS') {
        setFormError(m.tooManyAttempts);
      } else {
        setFormError(m.error);
      }
    }
  };

  const id = (name: string) => `account-${mode}-${name}`;
  const otherMode = mode === 'login' ? '/account/register' : '/account/login';
  const otherHref = `${href(otherMode)}${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`;

  return (
    <div className={cn(sfCard, 'enter-up p-6 sm:p-8')}>
      <h1 className={cn(headingFont, 'text-2xl font-semibold tracking-tight')}>
        {mode === 'login' ? m.signInTitle : m.registerTitle}
      </h1>
      <p className="mt-2 text-sm text-(--sf-muted)">
        {mode === 'login' ? m.signInSubtitle : t(m.registerSubtitle, { store: store.name })}
      </p>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        {formError && <FormNotice tone="error">{formError}</FormNotice>}
        {mode === 'register' && (
          <FormField
            id={id('name')}
            label={m.name}
            autoComplete="name"
            registration={register('name')}
            error={errors.name}
          />
        )}
        <FormField
          id={id('email')}
          label={m.email}
          type="email"
          autoComplete="email"
          dir="ltr"
          registration={register('email')}
          error={errors.email}
        />
        {mode === 'register' && (
          <FormField
            id={id('phone')}
            label={m.phoneOptional}
            type="tel"
            autoComplete="tel"
            dir="ltr"
            registration={register('phone')}
            error={errors.phone}
          />
        )}
        <FormField
          id={id('password')}
          label={m.password}
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          dir="ltr"
          hint={mode === 'register' ? m.passwordHint : undefined}
          registration={register('password')}
          error={errors.password}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className={sfButton({ size: 'lg' }, 'w-full')}
        >
          {isSubmitting && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {mode === 'login' ? m.signIn : m.register}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-(--sf-muted)">
        {mode === 'login' ? m.noAccount : m.haveAccount}{' '}
        <Link href={otherHref} className="font-medium text-(--sf-primary)">
          {mode === 'login' ? m.register : m.signIn}
        </Link>
      </p>
    </div>
  );
}
