import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/** Native select styled to match the text inputs (accessible and mobile friendly). */
export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className={cn('relative', className)}>
      <select
        className={cn(
          'h-10 w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white ps-3 pe-9 text-sm text-slate-700 shadow-xs',
          'transition-[border-color,box-shadow] duration-150 hover:border-slate-300',
          'focus:border-violet-500 focus:ring-4 focus:ring-violet-100 focus:outline-none',
          'aria-invalid:border-red-400',
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}
