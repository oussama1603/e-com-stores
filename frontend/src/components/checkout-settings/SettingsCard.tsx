import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** White card with a title bar and an optional footer, as used on the settings pages. */
export function SettingsCard({
  title,
  description,
  action,
  footer,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn('rounded-xl border border-slate-200 bg-white shadow-card enter-up', className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
        </div>
        {action}
      </div>
      <div className="px-6 py-6">{children}</div>
      {footer ? (
        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:justify-end">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
