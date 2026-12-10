'use client';

import {
  MAX_PACK_ITEMS,
  packStock,
  variantLabel,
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
  type UseFormSetValue,
} from 'react-hook-form';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';
import { ProductThumb } from './ProductThumb';

/** What the pack form needs to know about a product that can go in a pack. */
interface Candidate {
  id: string;
  name: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  optionName: string | null;
  option2Name: string | null;
  variants: {
    id: string;
    label: string;
    label2: string | null;
    price: number | null;
    stock: number;
  }[];
}

const toCandidate = (p: Product): Candidate => ({
  id: p.id,
  name: p.name,
  price: p.price,
  stock: p.stock,
  imageUrl: p.images[0]?.url ?? null,
  optionName: p.optionName,
  option2Name: p.option2Name,
  variants: p.variants.map((v) => ({
    id: v.id!,
    label: v.label,
    label2: v.label2,
    price: v.price,
    stock: v.stock,
  })),
});

/**
 * The products of a pack: search the store's products, pick which choice
 * (10 ml) and how many of each. Shows what they cost one by one, what the
 * shopper saves at the pack price, and how many packs the stock makes.
 */
export function PackContents({
  storeId,
  packId,
  control,
  setValue,
  errors,
  currency,
}: {
  storeId: string;
  /** The pack being edited, so it is not offered as its own content. */
  packId: string | null;
  control: Control<ProductFormValues>;
  setValue: UseFormSetValue<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
  currency: string;
}) {
  const { fields, append, remove } = useFieldArray({ control, name: 'packItems', keyName: 'key' });
  const items = useWatch({ control, name: 'packItems' }) ?? [];
  const price = Number(useWatch({ control, name: 'price' })) || 0;
  const [known, setKnown] = useState<Record<string, Candidate>>({});
  const money = (value: number) => formatMoney(value, currency);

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

  const lines = items.map((item) => {
    const product = item.productId ? known[item.productId] : undefined;
    const variant = product?.variants.find((v) => v.id === item.variantId) ?? null;
    const unit = product ? (variant?.price ?? product.price) : 0;
    const stock = product ? (product.variants.length ? (variant?.stock ?? 0) : product.stock) : 0;
    return { product, variant, unit, stock, quantity: Number(item.quantity) || 0 };
  });
  const regular = lines.reduce((sum, l) => sum + l.unit * l.quantity, 0);
  const ready = lines.every((l) => l.product && (l.product.variants.length === 0 || l.variant));
  const available = ready
    ? packStock(lines.map((l) => ({ stock: l.stock, quantity: l.quantity || 1 })))
    : null;
  const saving = regular - price;

  const add = (candidate: Candidate) => {
    setKnown((prev) => ({ ...prev, [candidate.id]: candidate }));
    // Packs are often of samples: start with the cheapest choice.
    const cheapest = [...candidate.variants].sort(
      (a, b) => (a.price ?? candidate.price) - (b.price ?? candidate.price),
    )[0];
    const variantId = cheapest?.id ?? null;
    const existing = items.findIndex(
      (i) => i.productId === candidate.id && (i.variantId ?? null) === variantId,
    );
    if (existing >= 0) {
      setValue(`packItems.${existing}.quantity`, (Number(items[existing]?.quantity) || 0) + 1, {
        shouldDirty: true,
      });
      return;
    }
    append({ productId: candidate.id, variantId, quantity: 1 });
  };

  const rootError = errors.packItems?.message ?? errors.packItems?.root?.message ?? null;

  return (
    <div className="flex flex-col gap-4">
      {fields.length > 0 ? (
        <ul className="m-0 flex list-none flex-col divide-y divide-slate-100 rounded-lg border border-slate-200 p-0">
          {fields.map((field, index) => {
            const line = lines[index];
            const product = line?.product;
            const itemErrors = errors.packItems?.[index];
            return (
              <li key={field.key} className="flex flex-wrap items-center gap-3 px-3 py-3">
                <ProductThumb url={product?.imageUrl ?? null} alt="" className="size-11" />
                <div className="min-w-40 flex-1">
                  <p className="m-0 truncate text-sm font-medium text-slate-900" dir="auto">
                    {product?.name ?? 'Loading…'}
                  </p>
                  {product && product.variants.length > 0 ? (
                    <select
                      aria-label={`Which ${product.optionName ?? 'choice'} of ${product.name}`}
                      value={items[index]?.variantId ?? ''}
                      onChange={(e) =>
                        setValue(`packItems.${index}.variantId`, e.target.value || null, {
                          shouldDirty: true,
                        })
                      }
                      className={cn(
                        'mt-1 h-8 max-w-full rounded-md border bg-white px-2 text-sm text-slate-800 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 focus:outline-none',
                        itemErrors?.variantId ? 'border-red-400' : 'border-slate-200',
                      )}
                    >
                      <option value="">Choose…</option>
                      {product.variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {variantLabel(product, v)} · {money(v.price ?? product.price)} · {v.stock}{' '}
                          in stock
                        </option>
                      ))}
                    </select>
                  ) : product ? (
                    <p className="m-0 mt-0.5 text-xs text-slate-500">
                      {money(product.price)} · {product.stock} in stock
                    </p>
                  ) : null}
                  {itemErrors?.variantId?.message || itemErrors?.productId?.message ? (
                    <p className="m-0 mt-1 text-xs text-red-600">
                      {itemErrors.variantId?.message ?? itemErrors.productId?.message}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    aria-label="One less"
                    disabled={(Number(items[index]?.quantity) || 1) <= 1}
                    onClick={() =>
                      setValue(
                        `packItems.${index}.quantity`,
                        (Number(items[index]?.quantity) || 1) - 1,
                        {
                          shouldDirty: true,
                        },
                      )
                    }
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus className="size-3.5" aria-hidden />
                  </button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums">
                    ×{items[index]?.quantity ?? 1}
                  </span>
                  <button
                    type="button"
                    aria-label="One more"
                    disabled={(Number(items[index]?.quantity) || 1) >= 20}
                    onClick={() =>
                      setValue(
                        `packItems.${index}.quantity`,
                        (Number(items[index]?.quantity) || 1) + 1,
                        {
                          shouldDirty: true,
                        },
                      )
                    }
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="size-3.5" aria-hidden />
                  </button>
                </div>
                <span className="w-24 text-end text-sm text-slate-700 tabular-nums">
                  {line?.product ? money(line.unit * line.quantity) : ''}
                </span>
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

      {fields.length > 0 && ready ? (
        <dl className="m-0 grid gap-x-6 gap-y-2 rounded-lg bg-slate-50 px-4 py-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Bought one by one</dt>
            <dd className="m-0 font-semibold text-slate-900 tabular-nums">{money(regular)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Customers save</dt>
            <dd
              className={cn(
                'm-0 font-semibold tabular-nums',
                price > 0 && saving > 0 ? 'text-emerald-700' : 'text-slate-900',
              )}
            >
              {price > 0 && saving > 0
                ? `${money(saving)} (${Math.round((saving / regular) * 100)}%)`
                : price > 0
                  ? 'Nothing: the pack costs as much or more'
                  : 'Set the pack price'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Packs in stock</dt>
            <dd className="m-0 font-semibold text-slate-900 tabular-nums">{available}</dd>
          </div>
        </dl>
      ) : null}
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
                    <span className="block text-xs text-slate-500">
                      {candidate.variants.length > 0
                        ? `${candidate.variants.length} choices`
                        : `${candidate.stock} in stock`}
                    </span>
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
