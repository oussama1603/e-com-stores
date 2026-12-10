'use client';

import {
  MAX_PACK_ITEMS,
  MAX_PACK_ITEM_QUANTITY,
  type ApiSuccess,
  type Product,
  type ProductFormValues,
} from '@multistore/shared';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { ProductThumb } from './ProductThumb';

/** What the pack form shows of a product: its name, reference and picture. */
interface Candidate {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  /** Its choices' names (10 ml, 100 ml), offered as sizes. */
  sizes: string[];
}

const toCandidate = (p: Product): Candidate => ({
  id: p.id,
  name: p.name,
  sku: p.sku,
  imageUrl: p.images[0]?.url ?? null,
  sizes: [...new Set(p.variants.map((v) => (v.label2 ? `${v.label} / ${v.label2}` : v.label)))],
});

/**
 * The products of a pack: search the store's products, then type the size
 * or volume of each in the pack (10 ml) and how many. Only the name and the
 * reference come from the product; the pack has its own price and stock.
 */
export function PackContents({
  storeId,
  packId,
  control,
  register,
  setValue,
  errors,
}: {
  storeId: string;
  /** The pack being edited, so it is not offered as its own content. */
  packId: string | null;
  control: Control<ProductFormValues>;
  register: UseFormRegister<ProductFormValues>;
  setValue: UseFormSetValue<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
}) {
  const { fields, append, remove } = useFieldArray({ control, name: 'packItems', keyName: 'key' });
  const items = useWatch({ control, name: 'packItems' }) ?? [];
  const [known, setKnown] = useState<Record<string, Candidate>>({});
  const listId = useId();

  // Details of the products already in the pack (when editing).
  const missing = items.map((i) => i.productId).filter((id) => id && !known[id]);
  const missingKey = [...new Set(missing)].join(',');
  useEffect(() => {
    if (!missingKey) return;
    let cancelled = false;
    void Promise.all(
      missingKey.split(',').map((id) =>
        api
          .get<ApiSuccess<Product>>(`/api/stores/${storeId}/products/${id}`)
          .then((r) => toCandidate(r.data))
          .catch(() => null),
      ),
    ).then((found) => {
      if (cancelled) return;
      setKnown((prev) => ({
        ...prev,
        ...Object.fromEntries(found.flatMap((c) => (c ? [[c.id, c]] : []))),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [missingKey, storeId]);

  const add = (candidate: Candidate) => {
    setKnown((prev) => ({ ...prev, [candidate.id]: candidate }));
    append({ productId: candidate.id, size: null, quantity: 1 });
  };

  const setQuantity = (index: number, quantity: number) =>
    setValue(`packItems.${index}.quantity`, quantity, { shouldDirty: true });

  const rootError = errors.packItems?.message ?? errors.packItems?.root?.message ?? null;

  return (
    <div className="flex flex-col gap-4">
      {fields.length > 0 ? (
        <ul className="m-0 flex list-none flex-col divide-y divide-slate-100 rounded-lg border border-slate-200 p-0">
          {fields.map((field, index) => {
            const product = known[items[index]?.productId ?? ''];
            const itemErrors = errors.packItems?.[index];
            const quantity = Number(items[index]?.quantity) || 1;
            const error = itemErrors?.size?.message ?? itemErrors?.productId?.message;
            return (
              <li key={field.key} className="flex flex-wrap items-center gap-3 px-3 py-3">
                <ProductThumb url={product?.imageUrl ?? null} alt="" className="size-11" />
                <div className="min-w-36 flex-1">
                  <p className="m-0 truncate text-sm font-medium text-slate-900" dir="auto">
                    {product?.name ?? 'Loading…'}
                  </p>
                  <p className="m-0 text-xs text-slate-500">
                    {product?.sku ? `Ref. ${product.sku}` : 'No reference'}
                  </p>
                  {error ? <p className="m-0 mt-1 text-xs text-red-600">{error}</p> : null}
                </div>
                <div className="w-32">
                  <input
                    type="text"
                    placeholder="Size, e.g. 10 ml"
                    aria-label={`Size or volume of ${product?.name ?? 'this product'} in the pack`}
                    list={product?.sizes.length ? `${listId}-${index}` : undefined}
                    maxLength={40}
                    className={cn(
                      'h-9 w-full rounded-md border bg-white px-2.5 text-sm text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 focus:outline-none',
                      itemErrors?.size ? 'border-red-400' : 'border-slate-200',
                    )}
                    {...register(`packItems.${index}.size`)}
                  />
                  {product?.sizes.length ? (
                    <datalist id={`${listId}-${index}`}>
                      {product.sizes.map((size) => (
                        <option key={size} value={size} />
                      ))}
                    </datalist>
                  ) : null}
                </div>
                <div className="flex items-center gap-1" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    aria-label="One less"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(index, quantity - 1)}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="size-3.5" aria-hidden />
                  </button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums">
                    ×{quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="One more"
                    disabled={quantity >= MAX_PACK_ITEM_QUANTITY}
                    onClick={() => setQuantity(index, quantity + 1)}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="size-3.5" aria-hidden />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${product?.name ?? 'product'} from the pack`}
                  onClick={() => remove(index)}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
          Search your products below and add the ones that go in this pack.
        </p>
      )}

      {fields.length < MAX_PACK_ITEMS ? (
        <ProductSearch storeId={storeId} excludeId={packId} onPick={add} />
      ) : (
        <p className="m-0 text-sm text-slate-500">
          A pack holds at most {MAX_PACK_ITEMS} products.
        </p>
      )}

      {rootError ? <p className="m-0 text-sm text-red-600">{rootError}</p> : null}
    </div>
  );
}

/** Finds products of the store to put in the pack (packs themselves are left out). */
function ProductSearch({
  storeId,
  excludeId,
  onPick,
}: {
  storeId: string;
  excludeId: string | null;
  onPick: (candidate: Candidate) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Candidate[] | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ pageSize: '8', sortBy: 'name', sortOrder: 'asc' });
      if (query.trim()) params.set('search', query.trim());
      api
        .get<ApiSuccess<Product[]>>(`/api/stores/${storeId}/products?${params.toString()}`)
        .then((r) => {
          if (!cancelled) {
            setResults(r.data.filter((p) => !p.isPack && p.id !== excludeId).map(toCandidate));
          }
        })
        .catch(() => !cancelled && setResults([]));
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open, storeId, excludeId]);

  const list = useMemo(() => results ?? [], [results]);

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        Add a product
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <input
          id={id}
          type="search"
          autoComplete="off"
          value={query}
          placeholder="Search your products by name or SKU"
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          aria-expanded={open}
          aria-controls={`${id}-results`}
          role="combobox"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white ps-9 pe-3 text-sm text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 focus:outline-none"
        />
      </div>
      {open ? (
        <ul
          id={`${id}-results`}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 m-0 mt-1 max-h-72 list-none overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        >
          {results === null ? (
            <li className="px-3 py-2 text-sm text-slate-500">Searching…</li>
          ) : list.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">No products found.</li>
          ) : (
            list.map((candidate) => (
              <li key={candidate.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onPick(candidate);
                    setQuery('');
                    setOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent px-2 py-1.5 text-start hover:bg-violet-50"
                >
                  <ProductThumb url={candidate.imageUrl} alt="" className="size-8" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-slate-900" dir="auto">
                      {candidate.name}
                    </span>
                    {candidate.sku ? (
                      <span className="block text-xs text-slate-500">Ref. {candidate.sku}</span>
                    ) : null}
                  </span>
                  <Plus className="size-4 text-violet-600" aria-hidden />
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
