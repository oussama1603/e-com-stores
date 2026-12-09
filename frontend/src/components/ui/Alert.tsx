import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'error' | 'success' | 'info' | 'warning';

const tones: Record<Tone, { box: string; icon: ReactNode }> = {
  error: {
    box: 'border-red-200 bg-red-50 text-red-800',
    icon: <AlertCircle className="size-4 shrink-0 text-red-600" aria-hidden />,
  },
  success: {
    box: 'border-green-200 bg-green-50 text-green-800',
    icon: <CheckCircle2 className="size-4 shrink-0 text-green-600" aria-hidden />,
  },
  warning: {
    box: 'border-amber-200 bg-amber-50 text-amber-900',
    icon: <AlertTriangle className="size-4 shrink-0 text-amber-600" aria-hidden />,
  },
  info: {
    box: 'border-violet-200 bg-violet-50 text-violet-800',
    icon: <Info className="size-4 shrink-0 text-violet-600" aria-hidden />,
  },
};

export function Alert({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const style = tones[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-lg border px-4 py-3 text-sm', style.box, className)}
    >
      <span className="mt-0.5">{style.icon}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div>{children}</div> : null}
      </div>
    </div>
  );
}
