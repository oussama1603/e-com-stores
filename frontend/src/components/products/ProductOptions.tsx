'use client';

import {
  MAX_PRODUCT_VARIANTS,
  type ProductFormValues,
  type ProductInput,
} from '@multistore/shared';
import { ArrowDown, ArrowUp, Plus, Shirt, SprayCan, Tags, Trash2 } from 'lucide-react';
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

/** Ready-made choice lists the owner can add in one click. */
const PRESETS = [
  {
    name: 'Size',
    label: 'Clothing sizes',
    icon: Shirt,
    choices: ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'],
  },
  {
    name: 'Volume',
    label: 'Perfume volumes',
    icon: SprayCan,
    choices: ['10 ml', '30 ml', '50 ml', '100 ml'],
  },
];

/** An empty price field means "the product's price"; any number is the choice's own price. */
const toPrice = (value: unknown) =>
  value === '' || value === null || value === undefined ? null : Number(value);

const inputClass = (invalid: boolean) =>
  cn(
    'h-10 w-full min-w-0 rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:ring-4 focus:outline-none',
    invalid
      ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
      : 'border-slate-200 hover:border-slate-300 focus:border-violet-500 focus:ring-violet-100',
  );

/**
 * The product's choices (sizes, bottle volumes...): each has a name, an
 * optional price of its own and its own stock.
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
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'variants',
    keyName: 'key',
  });
  const optionName = useWatch({ control, name: 'optionName' });
  const variants = useWatch({ control, name: 'variants' }) ?? [];
  const enabled = fields.length > 0;
  const full = fields.length >= MAX_PRODUCT_VARIANTS;

  function addPreset(preset: (typeof PRESETS)[number]) {
    if (!optionName) setValue('optionName', preset.name, { shouldDirty: true });
    const taken = new Set(variants.map((v) => v.label.trim().toLowerCase()));
    const fresh = preset.choices
      .filter((label) => !taken.has(label.toLowerCase()))
      .slice(0, MAX_PRODUCT_VARIANTS - fields.length)
      .map((label) => ({ label, price: null, stock: 0 }));
    if (fresh.length > 0) append(fresh, { shouldFocus: false });
  }

  function turnOff() {
    remove();
    setValue('optionName', null, { shouldDirty: true });
  }

  if (!enabled) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-slate-500">
          Let shoppers pick a size, a bottle volume or another choice. Each choice can have its own
          price and stock.
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Button
              key={preset.name}
              type="button"
              variant="outline"
              size="sm"
              icon={<preset.icon className="size-4" aria-hidden />}
              onClick={() => addPreset(preset)}
            >
              {preset.label}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<Plus className="size-4" aria-hidden />}
            onClick={() => append({ label: '', price: null, stock: 0 })}
          >
            My own choices
          </Button>
        </div>
      </div>
    );
  }

  const variantErrors = errors.variants;
  const listError = variantErrors?.message ?? variantErrors?.root?.message;

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label="Option name"
        placeholder="e.g. Size, Volume, Color"
        icon={<Tags />}
        hint="Shown to shoppers above the choices."
        error={errors.optionName?.message}
        dir="auto"
        {...register('optionName')}
      />

      <div className="flex flex-col gap-2">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] gap-2 text-sm font-medium text-slate-700 sm:grid">
          <span>Choice</span>
          <span>Price ({currency})</span>
          <span>Stock</span>
          <span className="w-[6.5rem]" />
        </div>
        {fields.map((field, index) => {
          const rowErrors = variantErrors?.[index];
          return (
            <div
              key={field.key}
              className="grid grid-cols-2 gap-2 rounded-lg border border-slate-100 p-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] sm:border-0 sm:p-0"
            >
              <div className="col-span-2 sm:col-span-1">
                <input
                  aria-label={`Choice ${index + 1} name`}
                  placeholder="e.g. XL or 10 ml"
                  dir="auto"
                  className={inputClass(Boolean(rowErrors?.label))}
                  {...register(`variants.${index}.label`)}
                />
                {rowErrors?.label && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {rowErrors.label.message}
                  </p>
                )}
              </div>
              <div>
                <input
                  aria-label={`Choice ${index + 1} price`}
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
                  aria-label={`Choice ${index + 1} stock`}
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
              <div className="col-span-2 flex justify-end gap-1 sm:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  aria-label={`Move ${variants[index]?.label || 'choice'} up`}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  icon={<ArrowUp className="size-4" aria-hidden />}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  aria-label={`Move ${variants[index]?.label || 'choice'} down`}
                  disabled={index === fields.length - 1}
                  onClick={() => move(index, index + 1)}
                  icon={<ArrowDown className="size-4" aria-hidden />}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="px-2 hover:text-red-600"
                  aria-label={`Remove ${variants[index]?.label || 'choice'}`}
                  onClick={() => remove(index)}
                  icon={<Trash2 className="size-4" aria-hidden />}
                />
              </div>
            </div>
          );
        })}
        {listError && (
          <p className="text-sm text-red-600" role="alert">
            {listError}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={full}
          icon={<Plus className="size-4" aria-hidden />}
          onClick={() => append({ label: '', price: null, stock: 0 })}
        >
          Add a choice
        </Button>
        {PRESETS.map((preset) => (
          <Button
            key={preset.name}
            type="button"
            variant="ghost"
            size="sm"
            disabled={full}
            icon={<preset.icon className="size-4" aria-hidden />}
            onClick={() => addPreset(preset)}
          >
            {preset.label}
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ms-auto text-slate-500 hover:text-red-600"
          onClick={turnOff}
        >
          Remove all choices
        </Button>
      </div>
      <p className="text-sm text-slate-500">
        Leave a price empty to use the product&apos;s price. The product&apos;s stock is the total
        of its choices.
      </p>
    </div>
  );
}
