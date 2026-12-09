'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ALGERIA_WILAYAS,
  createStandardAddressSchema,
  createWilayaAddressSchema,
  MAX_CUSTOMER_ADDRESSES,
  wilayaLabel,
  type CustomerAddress,
  type CustomerAddressInput,
} from '@multistore/shared';
import { Loader2, MapPin, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm, type FieldError, type Resolver } from 'react-hook-form';
import { ApiError } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { accountClient } from '@/lib/storefront-client';
import { useStorefront } from '../StorefrontProvider';
import { headingFont, sfButton, sfCard, sfInput } from '../ui';
import { addressLines } from './address-lines';
import { FormField, FormNotice } from './FormField';

/** Every field a saved address can have; wilaya stores use only some of them. */
interface AddressValues {
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  wilaya: string;
  isDefault: boolean;
}

function toValues(address: CustomerAddress | null, fallbackName: string): AddressValues {
  return {
    fullName: address?.fullName ?? fallbackName,
    phone: address?.phone ?? '',
    line1: address?.line1 ?? '',
    line2: address?.line2 ?? '',
    city: address?.city ?? '',
    region: address?.region ?? '',
    postalCode: address?.postalCode ?? '',
    country: address?.country ?? '',
    wilaya: address?.wilaya ? String(address.wilaya) : '',
    isDefault: address?.isDefault ?? false,
  };
}

function AddressForm({
  address,
  customerName,
  onDone,
}: {
  address: CustomerAddress | null;
  customerName: string;
  onDone: () => void;
}) {
  const { store, messages, t } = useStorefront();
  const m = messages.account;
  const c = messages.checkout;
  const router = useRouter();
  const wilayaStore = store.wilayaRates !== null;
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      wilayaStore
        ? createWilayaAddressSchema(messages.validation)
        : createStandardAddressSchema(messages.validation),
    [wilayaStore, messages.validation],
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AddressValues, unknown, CustomerAddressInput>({
    // One form for both address kinds; the schema keeps only the fields of this store's kind.
    resolver: zodResolver(schema) as unknown as Resolver<
      AddressValues,
      unknown,
      CustomerAddressInput
    >,
    defaultValues: toValues(address, customerName),
  });

  const onSubmit = async (values: CustomerAddressInput) => {
    setFormError(null);
    try {
      if (address) await accountClient.updateAddress(store.slug, address.id, values);
      else await accountClient.createAddress(store.slug, values);
      router.refresh();
      onDone();
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.code === 'ADDRESS_LIMIT'
          ? t(m.addressLimit, { max: MAX_CUSTOMER_ADDRESSES })
          : m.error,
      );
    }
  };

  const id = (name: string) => `address-${address?.id ?? 'new'}-${name}`;
  const field = (
    name: Exclude<keyof AddressValues, 'isDefault' | 'wilaya'>,
    label: string,
    extra: Partial<Parameters<typeof FormField>[0]> = {},
  ) => (
    <FormField
      id={id(name)}
      label={label}
      registration={register(name)}
      error={errors[name] as FieldError | undefined}
      {...extra}
    />
  );

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className={cn(sfCard, 'enter-up space-y-4 p-5 sm:p-6')}
    >
      <h2 className={cn(headingFont, 'text-lg font-semibold')}>
        {address ? m.editAddress : m.addAddress}
      </h2>
      {formError && <FormNotice tone="error">{formError}</FormNotice>}
      <div className="grid gap-4 sm:grid-cols-2">
        {field('fullName', c.fullName, { autoComplete: 'name' })}
        {field('phone', c.phone, {
          type: 'tel',
          autoComplete: 'tel',
          dir: 'ltr',
          ...(wilayaStore ? { placeholder: '05XX XX XX XX' } : {}),
        })}
        {wilayaStore ? (
          <div className="sm:col-span-2">
            <label htmlFor={id('wilaya')} className="mb-1.5 block text-sm font-medium">
              {c.wilaya}
            </label>
            <select
              id={id('wilaya')}
              aria-invalid={errors.wilaya ? true : undefined}
              className={cn(sfInput, 'cursor-pointer')}
              {...register('wilaya')}
            >
              <option value="">{c.chooseWilaya}</option>
              {ALGERIA_WILAYAS.map((wilaya) => (
                <option key={wilaya.code} value={wilaya.code}>
                  {wilayaLabel(wilaya, store.language)}
                </option>
              ))}
            </select>
            {errors.wilaya?.message && (
              <p className="mt-1.5 text-sm text-red-600">{errors.wilaya.message}</p>
            )}
          </div>
        ) : (
          <>
            {field('line1', c.address1, {
              autoComplete: 'address-line1',
              className: 'sm:col-span-2',
            })}
            {field('line2', c.address2, {
              autoComplete: 'address-line2',
              className: 'sm:col-span-2',
            })}
            {field('city', c.city, { autoComplete: 'address-level2' })}
            {field('region', c.region, { autoComplete: 'address-level1' })}
            {field('postalCode', c.postalCode, { autoComplete: 'postal-code' })}
            {field('country', c.country, { autoComplete: 'country-name' })}
          </>
        )}
      </div>
      {!address?.isDefault && (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-(--sf-primary)"
            {...register('isDefault')}
          />
          {m.makeDefault}
        </label>
      )}
      <div className="flex flex-wrap gap-3 pt-1">
        <button type="submit" disabled={isSubmitting} className={sfButton()}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {isSubmitting ? m.saving : m.save}
        </button>
        <button type="button" onClick={onDone} className={sfButton({ variant: 'outline' })}>
          {m.cancel}
        </button>
      </div>
    </form>
  );
}

function AddressCard({
  address,
  index,
  onEdit,
}: {
  address: CustomerAddress;
  index: number;
  onEdit: () => void;
}) {
  const { store, messages } = useStorefront();
  const m = messages.account;
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(false);
    try {
      await action();
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  const link =
    'cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-(--sf-primary) hover:underline disabled:opacity-60';

  return (
    <li style={stagger(index)} className={cn(sfCard, 'enter-up flex flex-col p-5')}>
      <div className="flex items-start justify-between gap-3">
        <MapPin className="mt-0.5 size-5 shrink-0 text-(--sf-primary)" aria-hidden />
        {address.isDefault && (
          <span className="rounded-full bg-(--sf-primary-soft) px-2.5 py-0.5 text-xs font-medium text-(--sf-primary)">
            {m.defaultAddress}
          </span>
        )}
      </div>
      <address className="mt-3 flex-1 text-sm leading-relaxed not-italic">
        {addressLines(address, store.language).map((line, i) => (
          <span key={i} dir="auto" className={cn('block', i === 0 && 'font-medium')}>
            {line}
          </span>
        ))}
      </address>
      {error && <p className="mt-3 text-sm text-red-600">{m.error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-(--sf-border) pt-4">
        {confirming ? (
          <>
            <span className="text-sm">{m.deleteAddressConfirm}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => accountClient.deleteAddress(store.slug, address.id))}
              className={cn(link, 'text-red-600')}
            >
              {m.delete}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={link}>
              {m.cancel}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onEdit} className={link}>
              {m.edit}
            </button>
            {!address.isDefault && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => accountClient.setDefaultAddress(store.slug, address.id))}
                className={link}
              >
                {m.setDefault}
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={cn(link, 'text-(--sf-muted)')}
            >
              {m.delete}
            </button>
          </>
        )}
      </div>
    </li>
  );
}

export function AddressBook({
  addresses,
  customerName,
}: {
  addresses: CustomerAddress[];
  customerName: string;
}) {
  const { messages, t } = useStorefront();
  const m = messages.account;
  const [editing, setEditing] = useState<'new' | string | null>(null);
  const full = addresses.length >= MAX_CUSTOMER_ADDRESSES;
  const editingAddress = addresses.find((a) => a.id === editing) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={cn(headingFont, 'text-xl font-semibold')}>{m.addresses}</h2>
        {editing === null && !full && (
          <button
            type="button"
            onClick={() => setEditing('new')}
            className={sfButton({ variant: 'soft', size: 'sm' })}
          >
            <Plus className="size-4" aria-hidden />
            {m.addAddress}
          </button>
        )}
      </div>

      {editing !== null && (
        <AddressForm
          key={editing}
          address={editingAddress}
          customerName={customerName}
          onDone={() => setEditing(null)}
        />
      )}

      {addresses.length === 0 && editing === null ? (
        <p className={cn(sfCard, 'p-6 text-sm text-(--sf-muted)')}>{m.noAddresses}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address, index) => (
            <AddressCard
              key={address.id}
              address={address}
              index={index}
              onEdit={() => setEditing(address.id)}
            />
          ))}
        </ul>
      )}
      {full && (
        <p className="text-sm text-(--sf-muted)">
          {t(m.addressLimit, { max: MAX_CUSTOMER_ADDRESSES })}
        </p>
      )}
    </div>
  );
}
