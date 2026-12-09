import { Store } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Logo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-lg',
          inverted ? 'bg-white text-violet-700' : 'bg-violet-600 text-white',
        )}
      >
        <Store className="size-4.5" aria-hidden />
      </span>
      <span
        className={cn(
          'text-lg font-semibold tracking-tight',
          inverted ? 'text-white' : 'text-slate-900',
        )}
      >
        Multistore
      </span>
    </span>
  );
}
