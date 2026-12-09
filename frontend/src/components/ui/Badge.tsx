import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'brand' | 'gray' | 'outline';

const tones: Record<Tone, string> = {
  brand: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  gray: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  outline: 'bg-white text-slate-600 ring-slate-200',
};

export function Badge({
  tone = 'gray',
  dot = false,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        tones[tone],
        className,
      )}
    >
      {dot ? (
        <span
          aria-hidden
          className={cn(
            'size-1.5 rounded-full',
            tone === 'brand' ? 'bg-violet-600' : 'bg-slate-400',
          )}
        />
      ) : null}
      {children}
    </span>
  );
}
