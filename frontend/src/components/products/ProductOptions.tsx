'use client';

import {
  MAX_PRODUCT_VARIANTS,
  variantKey,
  type ProductFormValues,
  type ProductInput,
} from '@multistore/shared';
import { Palette, Plus, Shirt, SprayCan, Tags, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { cn } from '@/lib/cn';

type FormVariant = NonNullable<ProductFormValues['variants']>[number];

interface Preset {
  name: string;
  label: string;
  icon: typeof Shirt;
  values: string[];
  colors?: boolean;
}

/** Ready-made value lists the owner can add in one click. */
const PRESETS: Preset[] = [
  {
    name: 'Size',
    label: 'Clothing sizes',
    icon: Shirt,
    values: ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'],
  },
  {
    name: 'Volume',
    label: 'Perfume volumes',
    icon: SprayCan,
    values: ['10 ml', '30 ml', '50 ml', '100 ml'],
  },
  {
    name: 'Color',
    label: 'Colors',
    icon: Palette,
    values: ['Black', 'White', 'Red', 'Blue', 'Green', 'Beige'],
    colors: true,
  },
];

/** Starting dots for common color names (English, French and Arabic); others start grey. */
const KNOWN_COLORS: Record<string, string> = {
  black: '#111111',
  noir: '#111111',
  أسود: '#111111',
  white: '#ffffff',
  blanc: '#ffffff',
  أبيض: '#ffffff',
  red: '#dc2626',
  rouge: '#dc2626',
  أحمر: '#dc2626',
  blue: '#2563eb',
  bleu: '#2563eb',
  أزرق: '#2563eb',
  navy: '#1e3a8a',
  green: '#16a34a',
  vert: '#16a34a',
  أخضر: '#16a34a',
  yellow: '#facc15',
  jaune: '#facc15',
  orange: '#f97316',
  pink: '#ec4899',
  rose: '#ec4899',
  purple: '#9333ea',
  violet: '#7c3aed',
  brown: '#78350f',
  marron: '#78350f',
  beige: '#e7d8bf',
  grey: '#6b7280',
  gray: '#6b7280',
  gris: '#6b7280',
  gold: '#d4a017',
  silver: '#c0c0c0',
};

const colorFor = (value: string) => KNOWN_COLORS[value.trim().toLowerCase()] ?? '#9ca3af';

/** An empty price field means "the product's price"; any number is the choice's own price. */
const toPrice = (value: unknown) =>
  value === '' || value === null || value === undefined || Number.isNaN(value)
    ? null
    : Number(value);

const unique = (values: (string | null | undefined)[]) => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = value?.trim().toLowerCase();
    if (!value || !key || seen.has(key)) continue;
    seen.add(key);
    result.push(value.trim());
  }
  return result;
};

const inputClass = (invalid: boolean) =>
  cn(
    'h-9 w-full min-w-0 rounded-lg border bg-white px-2.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:ring-4 focus:outline-none',
    invalid
      ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
      : 'border-slate-200 hover:border-slate-300 focus:border-violet-500 focus:ring-violet-100',
  );

/**
 * The product's options: one (Size) or two (Size and Color). The owner lists
 * the values of each option; every combination becomes a row with its own
 * price (empty: the product's price) and stock.
 */
export function ProductOptions({
  control,
  register,
  setValue,
  errors,
  currency,
}: {
  control: Control<ProductFormValues, unknown, ProductInput>;
  register: UseFormRegister<ProductFormValues>;
  setValue: UseFormSetValue<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
  currency: string;
}) {
  // keyName keeps react-hook-form's own row key apart from a choice's saved id.
  const { fields, replace } = useFieldArray({ control, name: 'variants', keyName: 'key' });
  const rows = useWatch({ control, name: 'variants' }) ?? [];
  const optionName = useWatch({ control, name: 'optionName' });
  const swatches = useWatch({ control, name: 'swatches' }) ?? {};

  // The values of each option, kept in the owner's order. A second option with
  // no values yet is [] (shown, but adds no combinations); none at all is null.
  const [values1, setValues1] = useState<string[]>(() => unique(rows.map((r) => r.label)));
  const [values2, setValues2] = useState<string[] | null>(() => {
    const second = unique(rows.map((r) => r.label2));
    return second.length > 0 ? second : null;
  });
  const [open, setOpen] = useState(rows.length > 0);
  const [limitHit, setLimitHit] = useState(false);
  const [bulkStock, setBulkStock] = useState('');
  const [bulkPrice, setBulkPrice] = useState('');

  /** Rebuilds the rows for new value lists, keeping each existing row's id, price and stock. */
  function rebuild(next1: string[], next2: string[] | null): boolean {
    const second = next2 && next2.length > 0 ? next2 : null;
    const count = next1.length * (second?.length ?? 1);
    if (count > MAX_PRODUCT_VARIANTS) {
      setLimitHit(true);
      return false;
    }
    setLimitHit(false);
    const existing = new Map(rows.map((r) => [variantKey(r), r]));
    const hadSecond = rows.some((r) => r.label2);
    const nextRows: FormVariant[] = next1.flatMap((label) =>
      (second ?? [null]).map((label2) => {
        const same = existing.get(variantKey({ label, label2 }));
        // A size that gains its first color keeps its price; the stock starts at 0.
        const before = same ?? (!hadSecond ? existing.get(variantKey({ label })) : undefined);
        return {
          ...(same?.id ? { id: same.id } : {}),
          label,
          label2,
          price: before?.price ?? null,
          stock: same?.stock ?? 0,
        };
      }),
    );
    replace(nextRows);
    setValues1(next1);
    setValues2(next2);
    return true;
  }

  function setSwatches(update: (current: Record<string, string>) => Record<string, string>) {
    setValue('swatches', update({ ...swatches }), { shouldDirty: true });
  }

  const dotsFor = (values: string[]) =>
    Object.fromEntries(values.map((v) => [v, swatches[v] ?? colorFor(v)]));

  function startWith(preset: Preset | null) {
    setOpen(true);
    if (!preset) return;
    if (!optionName) setValue('optionName', preset.name, { shouldDirty: true });
    if (rebuild(preset.values, values2) && preset.colors) {
      setSwatches((s) => ({ ...s, ...dotsFor(preset.values) }));
    }
  }

  function addSecond(preset: Preset | null) {
    if (preset) setValue('option2Name', preset.name, { shouldDirty: true });
    const room = Math.floor(MAX_PRODUCT_VARIANTS / Math.max(values1.length, 1));
    const values = preset ? preset.values.slice(0, room) : [];
    if (rebuild(values1, values) && preset?.colors) {
      setSwatches((s) => ({ ...s, ...dotsFor(values) }));
    }
  }

  function removeSecond() {
    rebuild(values1, null);
    setValue('option2Name', null, { shouldDirty: true });
  }

  function turnOff() {
    replace([]);
    setValues1([]);
    setValues2(null);
    setOpen(false);
    setLimitHit(false);
    setValue('optionName', null, { shouldDirty: true });
    setValue('option2Name', null, { shouldDirty: true });
    setValue('swatches', {}, { shouldDirty: true });
  }

  function applyToAll(field: 'stock' | 'price', raw: string) {
    if (field === 'stock' && raw === '') return;
    const value = field === 'stock' ? Math.max(0, Math.floor(Number(raw))) : toPrice(raw);
    fields.forEach((_, index) =>
      setValue(`variants.${index}.${field}`, value as never, { shouldDirty: true }),
    );
  }

  if (!open) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-slate-500">
          Let shoppers pick a size, a color, a bottle volume or another choice. Each choice can have
          its own price and stock.
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Button
              key={preset.name}
              type="button"
              variant="outline"
              size="sm"
              icon={<preset.icon className="size-4" aria-hidden />}
              onClick={() => startWith(preset)}
            >
              {preset.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<Plus className="size-4" aria-hidden />}
            onClick={() => startWith(null)}
          >
            My own choices
          </Button>
        </div>
      </div>
    );
  }

  const variantErrors = errors.variants;
  const listError = variantErrors?.message ?? variantErrors?.root?.message;
  const twoOptions = values2 !== null;

  return (
    <div className="flex flex-col gap-5">
      <OptionEditor
        title={twoOptions ? 'First option' : 'Option'}
        nameField={register('optionName')}
        nameError={errors.optionName?.message}
        placeholder="e.g. Size, Volume, Color"
        values={values1}
        swatches={swatches}
        onValues={(next) => rebuild(next, values2)}
        onSwatches={setSwatches}
      />

      {twoOptions ? (
        <OptionEditor
          title="Second option"
          nameField={register('option2Name')}
          nameError={errors.option2Name?.message}
          placeholder="e.g. Color"
          values={values2}
          swatches={swatches}
          onValues={(next) => rebuild(values1, next)}
          onSwatches={setSwatches}
          onRemove={removeSecond}
        />
      ) : (
        values1.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-200 px-3 py-2.5">
            <span className="text-sm text-slate-600">Add a second option:</span>
            {PRESETS.filter((p) => p.name !== optionName).map((preset) => (
              <Button
                key={preset.name}
                type="button"
                variant="ghost"
                size="sm"
                icon={<preset.icon className="size-4" aria-hidden />}
                onClick={() => addSecond(preset)}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={<Plus className="size-4" aria-hidden />}
              onClick={() => addSecond(null)}
            >
              My own
            </Button>
          </div>
        )
      )}

      {limitHit && (
        <p className="text-sm text-red-600" role="alert">
          A product can have at most {MAX_PRODUCT_VARIANTS} combinations. Remove some values first.
        </p>
      )}

      {fields.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-2.5">
            <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
              Price for all ({currency})
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="Same"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
                className={cn(inputClass(false), 'w-28')}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyToAll('price', bulkPrice)}
            >
              Apply
            </Button>
            <label className="ms-2 flex flex-col gap-1 text-xs font-medium text-slate-600">
              Stock for all
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={bulkStock}
                onChange={(e) => setBulkStock(e.target.value)}
                className={cn(inputClass(false), 'w-24')}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyToAll('stock', bulkStock)}
            >
              Apply
            </Button>
          </div>

          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-2 px-1 text-sm font-medium text-slate-700">
            <span>{twoOptions ? 'Combination' : 'Choice'}</span>
            <span>Price ({currency})</span>
            <span>Stock</span>
          </div>
          {fields.map((field, index) => {
            const row = rows[index];
            const rowErrors = variantErrors?.[index];
            const label = row?.label ?? '';
            const label2 = row?.label2 ?? null;
            const name = label2 ? `${label} ${label2}` : label;
            const nameError = rowErrors?.label ?? rowErrors?.label2;
            return (
              <div
                key={field.key}
                className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)] items-start gap-2"
              >
                <div className="flex min-h-9 flex-wrap items-center gap-x-1.5 px-1 text-sm text-slate-900">
                  <ValueName value={label} swatch={swatches[label]} />
                  {label2 && (
                    <>
                      <span className="text-slate-300">/</span>
                      <ValueName value={label2} swatch={swatches[label2]} />
                    </>
                  )}
                  {nameError && (
                    <span className="w-full text-sm text-red-600" role="alert">
                      {nameError.message}
                    </span>
                  )}
                </div>
                <div>
                  <input
                    aria-label={`${name} price`}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="Same"
                    className={inputClass(Boolean(rowErrors?.price))}
                    {...register(`variants.${index}.price`, { setValueAs: toPrice })}
                  />
                  {rowErrors?.price && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {rowErrors.price.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    aria-label={`${name} stock`}
                    type="number"
                    inputMode="numeric"
                    step="1"
                    min="0"
                    className={inputClass(Boolean(rowErrors?.stock))}
                    {...register(`variants.${index}.stock`, { valueAsNumber: true })}
                  />
                  {rowErrors?.stock && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {rowErrors.stock.message}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {listError && (
        <p className="text-sm text-red-600" role="alert">
          {listError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Leave a price empty to use the product&apos;s price. The product&apos;s stock is the total
          of its choices.
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-slate-500 hover:text-red-600"
          onClick={turnOff}
        >
          Remove all options
        </Button>
      </div>
    </div>
  );
}

function ValueName({ value, swatch }: { value: string; swatch: string | undefined }) {
  return (
    <span className="inline-flex items-center gap-1.5" dir="auto">
      {swatch && (
        <span
          aria-hidden
          className="size-3.5 shrink-0 rounded-full ring-1 ring-slate-300"
          style={{ backgroundColor: swatch }}
        />
      )}
      {value}
    </span>
  );
}

/** One option: its name, its values as removable chips, and optional color dots. */
function OptionEditor({
  title,
  nameField,
  nameError,
  placeholder,
  values,
  swatches,
  onValues,
  onSwatches,
  onRemove,
}: {
  title: string;
  nameField: ReturnType<UseFormRegister<ProductFormValues>>;
  nameError: string | undefined;
  placeholder: string;
  values: string[];
  swatches: Record<string, string>;
  onValues: (values: string[]) => boolean;
  onSwatches: (update: (current: Record<string, string>) => Record<string, string>) => void;
  onRemove?: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const colors = values.some((v) => swatches[v]);

  function add(raw: string) {
    const parts = raw
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    if (parts.some((p) => p.length > 40)) {
      setError('A value must be at most 40 characters.');
      return;
    }
    const next = unique([...values, ...parts]);
    if (next.length === values.length) {
      setError('This value is already in the list.');
      return;
    }
    if (!onValues(next)) return;
    setDraft('');
    setError(null);
    if (colors) {
      onSwatches((s) => ({
        ...s,
        ...Object.fromEntries(next.filter((v) => !s[v]).map((v) => [v, colorFor(v)])),
      }));
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(draft);
    } else if (event.key === 'Backspace' && draft === '' && values.length > 0) {
      onValues(values.slice(0, -1));
    }
  }

  function toggleColors(on: boolean) {
    onSwatches((s) => {
      const next = { ...s };
      for (const value of values) {
        if (on) next[value] = next[value] ?? colorFor(value);
        else delete next[value];
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-me-1 -mt-1 text-slate-500 hover:text-red-600"
            onClick={onRemove}
          >
            Remove
          </Button>
        )}
      </div>
      <TextField
        label="Name"
        placeholder={placeholder}
        icon={<Tags />}
        error={nameError}
        dir="auto"
        {...nameField}
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-slate-700">Values</span>
        <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
          {values.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-1 rounded-md bg-violet-50 py-0.5 ps-1.5 pe-1 text-sm text-violet-800"
            >
              {colors && (
                <input
                  type="color"
                  aria-label={`Color of ${value}`}
                  value={swatches[value] ?? colorFor(value)}
                  onChange={(e) => {
                    const color = e.target.value;
                    onSwatches((s) => ({ ...s, [value]: color }));
                  }}
                  className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-slate-300 [&::-webkit-color-swatch-wrapper]:p-0"
                />
              )}
              <span dir="auto">{value}</span>
              <button
                type="button"
                aria-label={`Remove ${value}`}
                onClick={() => onValues(values.filter((v) => v !== value))}
                className="flex size-5 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-violet-500 hover:bg-violet-100 hover:text-violet-800"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </span>
          ))}
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(null);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => {
              if (draft.trim()) add(draft);
            }}
            placeholder={values.length === 0 ? 'Type a value and press Enter' : 'Add more'}
            aria-label={`${title} values`}
            dir="auto"
            className="h-7 min-w-32 flex-1 border-0 bg-transparent px-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-sm text-slate-500">Press Enter or a comma after each value.</p>
        )}
      </div>
      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="size-4 accent-violet-600"
          checked={colors}
          disabled={values.length === 0}
          onChange={(e) => toggleColors(e.target.checked)}
        />
        Show these values as color dots
      </label>
    </div>
  );
}
