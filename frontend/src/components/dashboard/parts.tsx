import { STATS_RANGES, type StatsGranularity, type StatsRange } from '@multistore/shared';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { enterUp } from '@/lib/motion';

/* Dates */

const UTC = { timeZone: 'UTC' } as const;
const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', ...UTC });
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', ...UTC });
const monthYearFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  ...UTC,
});

/** Short axis label of a chart bucket. */
export function bucketLabel(date: string, granularity: StatsGranularity): string {
  const d = new Date(`${date}T00:00:00Z`);
  return granularity === 'month' ? monthFormat.format(d) : dayFormat.format(d);
}

/** Full name of a chart bucket, for tooltips. */
export function bucketTitle(date: string, granularity: StatsGranularity): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (granularity === 'month') return monthYearFormat.format(d);
  if (granularity === 'week') return `Week of ${dayFormat.format(d)}`;
  return dayFormat.format(d);
}

/* Range picker */

export function RangeTabs({ current, basePath }: { current: StatsRange; basePath: string }) {
  return (
    <nav
      aria-label="Time range"
      className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-card sm:inline-flex"
    >
      {STATS_RANGES.map((range) => {
        const active = range.key === current;
        return (
          <Link
            key={range.key}
            href={`${basePath}?range=${range.key}`}
            scroll={false}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'shrink-0 rounded-md px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap no-underline transition-colors duration-150 hover:no-underline',
              active
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )}
          >
            {range.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* Change versus the previous period */

export function Delta({
  current,
  previous,
  compact = false,
  none = 'No sales either period',
}: {
  current: number;
  previous: number;
  /** Said when both periods are zero. */
  none?: string;
  /** Leave out the "vs previous period" words (tables, where the column says it). */
  compact?: boolean;
}) {
  if (previous === 0 && current === 0) {
    return <span className="text-xs text-slate-400">{compact ? '—' : none}</span>;
  }
  if (previous === 0) {
    return (
      <span className="text-xs font-medium text-slate-500">
        {compact ? 'New' : 'New this period'}
      </span>
    );
  }
  const change = (current - previous) / previous;
  const rounded = Math.round(change * 100);
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      <span
        className={cn(
          'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold',
          rounded > 0 && 'bg-emerald-50 text-emerald-700',
          rounded < 0 && 'bg-rose-50 text-rose-700',
          rounded === 0 && 'bg-slate-100 text-slate-600',
        )}
      >
        <Icon className="size-3" aria-hidden />
        {rounded > 0 ? '+' : ''}
        {rounded}%
      </span>
      {compact ? null : 'vs previous period'}
    </span>
  );
}

/* Cards */

export function KpiCard({
  label,
  value,
  icon,
  footer,
  style,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  footer?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cn(enterUp, 'rounded-xl border border-slate-200 bg-white p-5 shadow-card')}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 [&>svg]:size-4.5">
          {icon}
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{value}</div>
      {footer ? <div className="mt-1.5">{footer}</div> : null}
    </div>
  );
}

export function DashboardPanel({
  title,
  description,
  action,
  children,
  style,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <section
      style={style}
      className={cn(
        enterUp,
        'flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-card',
        className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/* Ranked horizontal bars (one series, so one color and no legend) */

export function BarList({
  rows,
  empty,
}: {
  rows: { key: string; label: ReactNode; value: number; display: string; hint?: string }[];
  empty: string;
}) {
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-slate-500">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li key={row.key} className="min-w-0">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-slate-800" dir="auto">
              {row.label}
            </span>
            <span className="shrink-0 font-medium text-slate-900 tabular-nums">
              {row.display}
              {row.hint ? (
                <span className="ms-1.5 font-normal text-slate-500">{row.hint}</span>
              ) : null}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-violet-500"
              style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 2 : 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
