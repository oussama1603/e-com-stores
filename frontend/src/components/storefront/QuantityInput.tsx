'use client';

import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useStorefront } from './StorefrontProvider';

export function QuantityInput({
  value,
  max,
  onChange,
  size = 'md',
  label,
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  size?: 'sm' | 'md';
  label?: string;
}) {
  const { messages } = useStorefront();
  const button =
    'flex items-center justify-center text-(--sf-text) transition-colors hover:bg-(--sf-primary-soft) disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer border-0 bg-transparent';
  const box = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';

  return (
    <div className="inline-flex items-center overflow-hidden rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface)">
      <button
        type="button"
        className={cn(button, box)}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label={messages.common.decrease}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={value}
        aria-label={label ?? messages.product.quantity}
        onChange={(e) => {
          const next = Number.parseInt(e.target.value, 10);
          if (Number.isFinite(next)) onChange(Math.max(1, Math.min(next, max)));
        }}
        className={cn(
          'w-12 border-0 bg-transparent text-center text-sm font-medium text-(--sf-text) [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none',
          size === 'sm' ? 'h-9' : 'h-11',
        )}
      />
      <button
        type="button"
        className={cn(button, box)}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={messages.common.increase}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
