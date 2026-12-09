'use client';

import type { InputHTMLAttributes } from 'react';
import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';
import { cn } from '@/lib/cn';
import { sfInput } from '../ui';

/** Labelled storefront input with its validation message. */
export function FormField({
  id,
  label,
  error,
  hint,
  registration,
  className,
  ...input
}: {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
  registration: UseFormRegisterReturn;
  className?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'>) {
  const describedBy = error?.message ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(sfInput, input.dir === 'ltr' && 'text-start')}
        {...input}
        {...registration}
      />
      {error?.message ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error.message}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-(--sf-muted)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Success or error line under an account form. */
export function FormNotice({ tone, children }: { tone: 'error' | 'success'; children: string }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-(--sf-radius) border px-4 py-3 text-sm',
        tone === 'error'
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700',
      )}
    >
      {children}
    </p>
  );
}
