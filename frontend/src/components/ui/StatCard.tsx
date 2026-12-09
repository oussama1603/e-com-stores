import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { enterUp } from '@/lib/motion';

export function StatCard({
  label,
  value,
  icon,
  hint,
  className,
  style,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  hint?: string;
  className?: string;
  /** Usually stagger(index) from lib/motion. */
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cn(
        enterUp,
        'rounded-xl border border-slate-200 bg-white p-5 shadow-card',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600 [&>svg]:size-4.5">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}
