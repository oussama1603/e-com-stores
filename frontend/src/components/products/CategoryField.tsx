'use client';

import { categoryInputSchema, type ApiSuccess, type Category } from '@multistore/shared';
import { Plus, Tag } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import Modal from 'react-bootstrap/Modal';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { ApiError, errorMessage } from '@/lib/api-error';

/** Category picker with a dialog to create a new category without leaving the form. */
export function CategoryField({
  storeId,
  categories: initialCategories,
  value,
  onChange,
  error,
}: {
  storeId: string;
  categories: Category[];
  value: string | null;
  onChange: (categoryId: string | null) => void;
  error?: string;
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  async function create(e: FormEvent) {
    // The dialog's form is rendered in a portal but is still nested in the product
    // form in the React tree, so stop the submit from reaching it.
    e.preventDefault();
    e.stopPropagation();
    const parsed = categoryInputSchema.safeParse({ name });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message);
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post<ApiSuccess<Category>>(
        `/api/stores/${storeId}/categories`,
        parsed.data,
      );
      setCategories((list) => [...list, data].sort((a, b) => a.name.localeCompare(b.name)));
      onChange(data.id);
      setCreating(false);
    } catch (err) {
      setNameError(
        err instanceof ApiError && err.fields?.name?.[0] ? err.fields.name[0] : errorMessage(err),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor="product-category" className="text-sm font-medium text-slate-700">
          Category
        </label>
        <button
          type="button"
          onClick={() => {
            setName('');
            setNameError(undefined);
            setCreating(true);
          }}
          className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-sm font-medium text-violet-600 hover:text-violet-800"
        >
          <Plus className="size-3.5" aria-hidden />
          New
        </button>
      </div>
      <Select
        id="product-category"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        aria-invalid={error ? true : undefined}
      >
        <option value="">No category</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <Modal show={creating} onHide={() => !saving && setCreating(false)} centered size="sm">
        <form onSubmit={(e) => void create(e)} noValidate className="p-6">
          <h2 className="text-lg font-semibold text-slate-900">New category</h2>
          <p className="mt-1 text-sm text-slate-500">
            Categories group products in the storefront.
          </p>
          <TextField
            className="mt-5"
            label="Name"
            icon={<Tag />}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(undefined);
            }}
            error={nameError}
            autoFocus
            dir="auto"
          />
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreating(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
