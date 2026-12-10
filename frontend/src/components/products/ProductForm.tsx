'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  productInputSchema,
  type ApiSuccess,
  type Category,
  type Product,
  type ProductFormValues,
  type ProductInput,
} from '@multistore/shared';
import { Barcode, Package, Type } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonClasses } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { applyApiErrors } from '@/lib/form-errors';
import { CategoryField } from './CategoryField';
import { ImageUploader } from './ImageUploader';
import { PackContents } from './PackContents';
import { ProductOptions } from './ProductOptions';

const DESCRIPTION_MAX = 5000;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
      </div>
      <div className="flex flex-col gap-5 p-5">{children}</div>
    </section>
  );
}

function toFormValues(product: Product | undefined, pack: boolean): ProductFormValues {
  if (!product) {
    return {
      name: '',
      description: '',
      price: undefined as unknown as number,
      stock: 0,
      sku: '',
      categoryId: null,
      status: 'DRAFT',
      images: [],
      optionName: null,
      option2Name: null,
      swatches: {},
      variants: [],
      isPack: pack,
      packItems: [],
    };
  }
  return {
    name: product.name,
    description: product.description,
    price: product.price,
    stock: product.stock,
    sku: product.sku ?? '',
    categoryId: product.category?.id ?? null,
    status: product.status,
    images: product.images.map(({ url, storageKey }) => ({ url, storageKey })),
    optionName: product.optionName,
    option2Name: product.option2Name,
    swatches: product.swatches,
    variants: product.variants.map(({ id, label, label2, price, stock }) => ({
      id,
      label,
      label2,
      price,
      stock,
    })),
    isPack: product.isPack,
    packItems: product.packItems.map(({ productId, variantId, quantity }) => ({
      productId,
      variantId,
      quantity,
    })),
  };
}

/** Create and edit form. Validation uses the same Zod schema as the API. */
export function ProductForm({
  storeId,
  currency,
  categories,
  product,
  pack = false,
}: {
  storeId: string;
  currency: string;
  categories: Category[];
  product?: Product;
  /** A new pack (editing knows from the product). */
  pack?: boolean;
}) {
  const isPack = product ? product.isPack : pack;
  const noun = isPack ? 'Pack' : 'Product';
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const listHref = `/stores/${storeId}/products`;
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting, isDirty, isSubmitSuccessful },
  } = useForm<ProductFormValues, unknown, ProductInput>({
    resolver: zodResolver(productInputSchema),
    defaultValues: toFormValues(product, pack),
  });

  const descriptionLength = useWatch({ control, name: 'description' })?.length ?? 0;
  const status = useWatch({ control, name: 'status' });
  const variants = useWatch({ control, name: 'variants' }) ?? [];
  const hasChoices = variants.length > 0;
  const choicesStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (product) {
        await api.put<ApiSuccess<Product>>(`/api/stores/${storeId}/products/${product.id}`, values);
        toast.success(`${noun} saved`, `"${values.name}" was updated.`);
      } else {
        await api.post<ApiSuccess<Product>>(`/api/stores/${storeId}/products`, values);
        toast.success(`${noun} added`, `"${values.name}" was added to the catalog.`);
      }
      router.push(listHref);
      router.refresh();
    } catch (error) {
      setFormError(
        applyApiErrors(error, setError, [
          'name',
          'description',
          'price',
          'stock',
          'sku',
          'categoryId',
          'status',
          'images',
          'optionName',
          'option2Name',
          'variants',
          'packItems',
        ]),
      );
      throw error;
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        onSubmit(e).catch(() => undefined);
      }}
    >
      {formError ? (
        <Alert tone="error" className="mb-6">
          {formError}
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Section title="Details">
            <TextField
              label="Name"
              placeholder="e.g. Merino Base Layer"
              icon={<Type />}
              error={errors.name?.message}
              dir="auto"
              {...register('name')}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="product-description" className="text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="product-description"
                rows={6}
                dir="auto"
                placeholder="What makes this product worth buying?"
                aria-invalid={errors.description ? true : undefined}
                className={cn(
                  'w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 focus:ring-4 focus:outline-none',
                  errors.description
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-200 hover:border-slate-300 focus:border-violet-500 focus:ring-violet-100',
                )}
                {...register('description')}
              />
              <div className="flex justify-between text-sm">
                <span className="text-red-600" role={errors.description ? 'alert' : undefined}>
                  {errors.description?.message}
                </span>
                <span
                  className={
                    descriptionLength > DESCRIPTION_MAX ? 'text-red-600' : 'text-slate-400'
                  }
                >
                  {descriptionLength} / {DESCRIPTION_MAX}
                </span>
              </div>
            </div>
          </Section>

          <Section title="Images">
            <Controller
              control={control}
              name="images"
              render={({ field, fieldState }) => (
                <ImageUploader
                  storeId={storeId}
                  value={field.value ?? []}
                  onChange={field.onChange}
                  error={fieldState.error?.message ?? errors.images?.root?.message}
                />
              )}
            />
          </Section>

          {isPack ? (
            <Section
              title="Products in this pack"
              description="Products of your store sold together. Buying a pack takes each of them from stock."
            >
              <PackContents
                storeId={storeId}
                packId={product?.id ?? null}
                control={control}
                setValue={setValue}
                errors={errors}
                currency={currency}
              />
            </Section>
          ) : (
            <Section
              title="Options"
              description="Sizes, volumes or other choices, each with its own price and stock."
            >
              <ProductOptions
                control={control}
                register={register}
                setValue={setValue}
                errors={errors}
                currency={currency}
              />
            </Section>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <Section title="Status">
            <div className="grid grid-cols-2 gap-2">
              {(['ACTIVE', 'DRAFT'] as const).map((value) => (
                <label
                  key={value}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                    status === value
                      ? 'border-violet-500 bg-violet-50/60 text-violet-800 ring-1 ring-violet-500'
                      : 'border-slate-200 text-slate-700 hover:border-slate-300',
                  )}
                >
                  <input
                    type="radio"
                    value={value}
                    className="size-4 accent-violet-600"
                    {...register('status')}
                  />
                  {value === 'ACTIVE' ? 'Active' : 'Draft'}
                </label>
              ))}
            </div>
            <p className="-mt-2 text-sm text-slate-500">
              {status === 'ACTIVE'
                ? 'Visible in the storefront and available to buy.'
                : 'Hidden from the storefront until you activate it.'}
            </p>
          </Section>

          <Section title="Pricing and inventory">
            <TextField
              label={`Price (${currency})`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0.00"
              hint={
                isPack
                  ? 'What the whole pack costs.'
                  : hasChoices
                    ? 'Used for choices without a price of their own.'
                    : undefined
              }
              error={errors.price?.message}
              {...register('price', { valueAsNumber: true })}
            />
            {isPack ? (
              <TextField
                key="pack-stock"
                label="Stock"
                icon={<Package />}
                value={product ? product.stock : '–'}
                readOnly
                disabled
                hint="Worked out from the stock of the products in the pack."
              />
            ) : hasChoices ? (
              <TextField
                key="choices-stock"
                label="Stock"
                icon={<Package />}
                value={choicesStock}
                readOnly
                disabled
                hint="The total of the choices' stock."
              />
            ) : (
              <TextField
                key="stock"
                label="Stock"
                type="number"
                inputMode="numeric"
                step="1"
                min="0"
                icon={<Package />}
                error={errors.stock?.message}
                {...register('stock', { valueAsNumber: true })}
              />
            )}
            <TextField
              label="SKU (optional)"
              placeholder="e.g. NW-APP-005"
              icon={<Barcode />}
              hint="Your own product code. Unique within this store. Letters, numbers, dashes and underscores."
              error={errors.sku?.message}
              className="[&_input]:uppercase"
              {...register('sku')}
            />
          </Section>

          <Section title="Organization">
            <Controller
              control={control}
              name="categoryId"
              render={({ field, fieldState }) => (
                <CategoryField
                  storeId={storeId}
                  categories={categories}
                  value={field.value ?? null}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </Section>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-8 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Link
          href={listHref}
          className={buttonClasses({ variant: 'outline' }, 'no-underline hover:no-underline')}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          loading={isSubmitting || isSubmitSuccessful}
          disabled={Boolean(product) && !isDirty}
        >
          {product ? `Save ${noun.toLowerCase()}` : `Add ${noun.toLowerCase()}`}
        </Button>
      </div>
    </form>
  );
}
