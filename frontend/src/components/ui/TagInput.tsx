'use client';

import { storeTagSchema } from '@multistore/shared';
import { X } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

/**
 * Words typed one by one: Enter or a comma adds the word, Backspace in an
 * empty field removes the last one.
 */
export function TagInput({
  label,
  value,
  onChange,
  max = 8,
  placeholder,
  hint,
  disabled,
}: {
  label: string;
  value: string[];
  onChange: (tags: string[]) => void;
  max?: number;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();
  const full = value.length >= max;

  const add = (raw: string) => {
    const words = raw
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    if (words.length === 0) return;
    const next = [...value];
    for (const word of words) {
      if (next.length >= max) break;
      const parsed = storeTagSchema.safeParse(word);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message);
        return;
      }
      if (!next.some((t) => t.toLowerCase() === parsed.data.toLowerCase())) next.push(parsed.data);
    }
    setError(undefined);
    setDraft('');
    onChange(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(draft);
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2 py-1.5 transition-colors focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100',
          error ? 'border-red-400' : 'border-slate-300',
          disabled && 'opacity-60',
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-violet-50 py-1 ps-2 pe-1 text-sm text-violet-800"
          >
            {tag}
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="flex size-5 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-violet-600 hover:bg-violet-100"
              aria-label={`Remove ${tag}`}
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={disabled || full}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError(undefined);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          placeholder={full ? '' : placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className="h-8 min-w-32 flex-1 border-0 bg-transparent px-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
