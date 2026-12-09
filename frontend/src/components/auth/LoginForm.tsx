'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@multistore/shared';
import { Lock, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { applyApiErrors } from '@/lib/form-errors';

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await api.post('/api/auth/login', values);
      router.replace(nextPath);
      router.refresh();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['email', 'password']));
      // Rethrow so react-hook-form does not mark the submit as successful.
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
        autoComplete="current-password"
        placeholder="Your password"
        icon={<Lock />}
        revealable
        error={errors.password?.message}
        {...register('password')}
      />
      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        loading={isSubmitting || isSubmitSuccessful}
      >
        Sign in
      </Button>
    </form>
  );
}
