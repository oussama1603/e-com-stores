'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ALGERIA_WILAYAS,
  createWilayaOrderSchema,
  wilayaLabel,
  type DeliveryType,
  type WilayaRate,
} from '@multistore/shared';
import { Building2, House } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch, type FieldError, type UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { cn } from '@/lib/cn';
import { useStorefront } from './StorefrontProvider';
import { sfInput } from './ui';

function wilayaFormSchema(messages: Parameters<typeof createWilayaOrderSchema>[0]) {
  return createWilayaOrderSchema(messages).pick({ customer: true, delivery: true });
}
type Schema = ReturnType<typeof wilayaFormSchema>;
export type WilayaFormInput = z.input<Schema>;
export type WilayaFormValues = z.output<Schema>;
export type WilayaForm = UseFormReturn<WilayaFormInput, unknown, WilayaFormValues>;

/** Form state for a wilaya order: name, phone, wilaya and delivery type. */
export function useWilayaForm(initial?: WilayaPrefill): WilayaForm {
  const { messages } = useStorefront();
  const schema = useMemo(() => wilayaFormSchema(messages.validation), [messages.validation]);
  return useForm<WilayaFormInput, unknown, WilayaFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customer: wilayaCustomer(initial),
      delivery: { wilaya: initial?.wilaya ? String(initial.wilaya) : '', type: 'HOME' },
    },
  });
}

/** Saved details used to fill the form: a name, a phone and a wilaya code. */
export interface WilayaPrefill {
  fullName: string;
  phone: string;
  wilaya: number | null;
}

/** Splits "Amine Benali" into first and last name for the form. */
export function wilayaCustomer(prefill?: WilayaPrefill | null) {
  const [firstName = '', ...rest] = (prefill?.fullName ?? '').trim().split(/\s+/);
  return { firstName, lastName: rest.join(' '), phone: prefill?.phone ?? '' };
}

/** The selected wilaya's prices and the price of the chosen delivery type. */
export function useWilayaDelivery(form: WilayaForm) {
  const { store } = useStorefront();
  const [wilaya, type] = useWatch({
    control: form.control,
    name: ['delivery.wilaya', 'delivery.type'],
  });
  const code = Number(wilaya);
  const rate: WilayaRate | undefined = store.wilayaRates?.find((r) => r.code === code);
  const price = rate ? (type === 'HOME' ? rate.home : rate.office) : null;
  return { code: rate ? code : null, rate, type: type as DeliveryType, price };
}

function FieldMessage({ id, error }: { id: string; error?: FieldError }) {
  if (!error?.message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-red-600">
      {error.message}
    </p>
  );
}

/** Name, surname, phone, wilaya and home or office delivery. */
export function WilayaFields({ form, idPrefix }: { form: WilayaForm; idPrefix: string }) {
  const { store, messages, money } = useStorefront();
  const m = messages.checkout;
  const {
    register,
    setValue,
    formState: { errors },
  } = form;
  const { rate, type } = useWilayaDelivery(form);
  const rates = store.wilayaRates ?? [];

  // Switch to the other delivery type when the wilaya does not offer the chosen one.
  useEffect(() => {
    if (!rate) return;
    const current = type === 'HOME' ? rate.home : rate.office;
    const other = type === 'HOME' ? rate.office : rate.home;
    if (current === null && other !== null) {
      setValue('delivery.type', type === 'HOME' ? 'OFFICE' : 'HOME');
    }
  }, [rate, type, setValue]);

  const id = (name: string) => `${idPrefix}-${name}`;
  const text = (name: 'firstName' | 'lastName' | 'phone', label: string, extra = {}) => {
    const error = errors.customer?.[name];
    return (
      <div>
        <label htmlFor={id(name)} className="mb-1.5 block text-sm font-medium">
          {label}
        </label>
        <input
          id={id(name)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? id(`${name}-error`) : undefined}
          className={sfInput}
          {...extra}
          {...register(`customer.${name}`)}
        />
        <FieldMessage id={id(`${name}-error`)} error={error} />
      </div>
    );
  };

  const options: {
    value: DeliveryType;
    label: string;
    icon: typeof House;
    price: number | null;
  }[] = [
    { value: 'HOME', label: m.deliveryHome, icon: House, price: rate ? rate.home : null },
    { value: 'OFFICE', label: m.deliveryOffice, icon: Building2, price: rate ? rate.office : null },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {text('firstName', m.firstName, { autoComplete: 'given-name' })}
        {text('lastName', m.lastName, { autoComplete: 'family-name' })}
      </div>
      {text('phone', m.phone, {
        type: 'tel',
        inputMode: 'tel',
        autoComplete: 'tel',
        dir: 'ltr',
        placeholder: '05XX XX XX XX',
        className: cn(sfInput, 'text-start'),
      })}

      <div>
        <label htmlFor={id('wilaya')} className="mb-1.5 block text-sm font-medium">
          {m.wilaya}
        </label>
        <select
          id={id('wilaya')}
          aria-invalid={errors.delivery?.wilaya ? true : undefined}
          className={cn(sfInput, 'cursor-pointer')}
          {...register('delivery.wilaya')}
        >
          <option value="">{m.chooseWilaya}</option>
          {ALGERIA_WILAYAS.map((wilaya) => {
            const r = rates.find((x) => x.code === wilaya.code);
            const closed = !r || (r.home === null && r.office === null);
            return (
              <option key={wilaya.code} value={wilaya.code} disabled={closed}>
                {wilayaLabel(wilaya, store.language)}
              </option>
            );
          })}
        </select>
        <FieldMessage
          id={id('wilaya-error')}
          error={errors.delivery?.wilaya as FieldError | undefined}
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium">{m.deliveryType}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map(({ value, label, icon: Icon, price }) => {
            const unavailable = rate !== undefined && price === null;
            return (
              <label
                key={value}
                className={cn(
                  'flex items-start gap-3 rounded-(--sf-radius) border p-3.5 transition-colors',
                  unavailable
                    ? 'cursor-not-allowed border-(--sf-border) opacity-50'
                    : type === value
                      ? 'cursor-pointer border-(--sf-primary) bg-(--sf-primary-soft)'
                      : 'cursor-pointer border-(--sf-border) hover:border-(--sf-primary)',
                )}
              >
                <input
                  type="radio"
                  value={value}
                  disabled={unavailable}
                  className="mt-1 size-4 accent-(--sf-primary)"
                  {...register('delivery.type')}
                />
                <Icon className="mt-0.5 size-5 shrink-0 text-(--sf-primary)" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-sm text-(--sf-muted)">
                    {unavailable ? m.deliveryUnavailable : price === null ? '-' : money(price)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
