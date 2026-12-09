'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '@multistore/shared';
import { Lock, Mail, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { applyApiErrors } from '@/lib/form-errors';

// The confirmation field exists only in the browser; the API receives registerSchema.
const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string().min(1, { error: 'Please confirm your password' }) })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match',
  });

export function RegisterForm() {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ confirmPassword: _confirm, ...values }) => {
    setFormError(null);
    try {
      await api.post('/api/auth/register', values);
      toast.success('Account created', 'Welcome to Multistore.');
      router.replace('/dashboard');
      router.refresh();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['name', 'email', 'password']));
      throw error;
    }
  });

  return (
    <form
      noValidate
      className="mt-8 flex flex-col gap-5"
      onSubmit={(e) => {
        onSubmit(e).catch(() => undefined);
      }}
    >
      {formError ? <Alert tone="error">{formError}</Alert> : null}
      <TextField
        label="Full name"
        autoComplete="name"
        placeholder="Jane Cooper"
        icon={<User />}
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        icon={<Mail />}
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label="Password"
        autoComplete="new-password"
        placeholder="Create a password"
        icon={<Lock />}
        revealable
        hint="At least 8 characters, with a letter and a number."
        error={errors.password?.message}
        {...register('password')}
      />
      <TextField
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        icon={<Lock />}
        revealable
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        loading={isSubmitting || isSubmitSuccessful}
      >
        Create account
      </Button>
    </form>
  );
}
