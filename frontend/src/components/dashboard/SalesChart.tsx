'use client';

import type { SalesPoint, StatsGranularity } from '@multistore/shared';
import { useId, useState } from 'react';
import { cn } from '@/lib/cn';
import { bucketLabel, bucketTitle } from './parts';

/** A round axis maximum and 4 steps up to it. */
function niceScale(max: number): { top: number; ticks: number[] } {
  if (max <= 0) return { top: 1, ticks: [0, 1] };
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= rough) ?? 10) * power;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Number(v.toFixed(6)));
  return { top, ticks };
}

/**
 * Bars over time for one measure (revenue or orders). One series, so one
 * color and no legend; the title names it. Hovering or focusing a bar shows
 * its exact value, and a hidden table gives screen readers every value.
 */
export function SalesChart({
  points,
  granularity,
  measure,
  currency = null,
  label,
}: {
  points: SalesPoint[];
  granularity: StatsGranularity;
  measure: 'revenue' | 'orders';
  /** Revenue is shown in this currency; orders as plain numbers. */
  currency?: string | null;
  label: string;
}) {
  const format = (value: number) =>
    currency
      ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value)
      : new Intl.NumberFormat('en-US').format(value);
  // Shorter numbers on the axis: $1.2K, 12K.
  const axis = (value: number) =>
    new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
      ...(currency ? { style: 'currency', currency } : {}),
    }).format(value);
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const values = points.map((p) => p[measure]);
  const { top, ticks } = niceScale(Math.max(...values, 0));
  const every = Math.max(1, Math.ceil(points.length / 7));
  const activePoint = active === null ? null : points[active];

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-56 ps-12" role="group" aria-label={label}>
        {/* Gridlines and y-axis labels, recessive. */}
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 flex items-center"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span className="w-12 shrink-0 translate-y-1/2 pe-2 text-end text-[11px] text-slate-400 tabular-nums">
              {axis(tick)}
            </span>
            <span className={cn('h-px flex-1', tick === 0 ? 'bg-slate-300' : 'bg-slate-100')} />
          </div>
        ))}

        {/* Bars. Each column is the hit target, wider and taller than its bar. */}
        <div
          className="absolute inset-y-0 end-0 start-12 flex items-end gap-[2px]"
          onMouseLeave={() => setActive(null)}
        >
          {points.map((point, index) => {
            const value = point[measure];
            const height = (value / top) * 100;
            return (
              <button
                key={point.date}
                type="button"
                aria-label={`${bucketTitle(point.date, granularity)}: ${format(value)}`}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                className="group relative flex h-full min-w-0 flex-1 cursor-default items-end border-0 bg-transparent p-0 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    'mx-auto block w-full max-w-7 rounded-t-[4px] transition-colors duration-100',
                    active === null
                      ? 'bg-violet-500'
                      : active === index
                        ? 'bg-violet-700'
                        : 'bg-violet-300',
                    'group-focus-visible:ring-2 group-focus-visible:ring-violet-300',
                  )}
                  style={{ height: value > 0 ? `max(${height}%, 3px)` : '0' }}
                />
              </button>
            );
          })}
        </div>

        {/* Tooltip */}
        {activePoint && active !== null ? (
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs whitespace-nowrap shadow-lg rtl:translate-x-1/2"
            style={{
              insetInlineStart: `calc(3rem + (100% - 3rem) * ${(active + 0.5) / points.length})`,
            }}
          >
            <p className="m-0 text-slate-500">{bucketTitle(activePoint.date, granularity)}</p>
            <p className="m-0 mt-0.5 font-semibold text-slate-900 tabular-nums">
              {format(activePoint[measure])}
            </p>
            {measure === 'revenue' ? (
              <p className="m-0 text-slate-500">
                {activePoint.orders} {activePoint.orders === 1 ? 'order' : 'orders'}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* X-axis labels, every few buckets so they never collide. */}
      <div aria-hidden className="flex gap-[2px] ps-12">
        {points.map((point, index) => (
          <span
            key={point.date}
            className="min-w-0 flex-1 overflow-visible text-center text-[11px] whitespace-nowrap text-slate-400"
          >
            {index % every === 0 ? bucketLabel(point.date, granularity) : ''}
          </span>
        ))}
      </div>

      <table id={`${id}-table`} className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <th scope="row">{bucketTitle(point.date, granularity)}</th>
              <td>{format(point[measure])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
