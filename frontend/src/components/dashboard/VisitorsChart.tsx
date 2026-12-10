'use client';

import type { StatsGranularity, VisitorPoint } from '@multistore/shared';
import { useId, useState } from 'react';
import { cn } from '@/lib/cn';
import { niceScale } from './scale';
import { bucketLabel, bucketTitle } from './parts';

const number = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/**
 * Visitors over time as a line with a soft area under it. One series, so one
 * color and no legend; hovering shows the bucket's visitors and page views,
 * and a hidden table gives screen readers every value.
 */
export function VisitorsChart({
  points,
  granularity,
  label,
}: {
  points: VisitorPoint[];
  granularity: StatsGranularity;
  label: string;
}) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const { top, ticks } = niceScale(Math.max(...points.map((p) => p.visitors), 0));
  const n = points.length;
  // x in 0..100 at the middle of each column, y in 0..100 from the top.
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const y = (v: number) => 100 - (v / top) * 100;
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.visitors)}`).join(' ');
  const area = n ? `${line} L${x(n - 1)},100 L${x(0)},100 Z` : '';
  const every = Math.max(1, Math.ceil(n / 7));
  const activePoint = active === null ? null : points[active];

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-56 ps-12" role="group" aria-label={label}>
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 flex items-center"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span className="w-12 shrink-0 translate-y-1/2 pe-2 text-end text-[11px] text-slate-400 tabular-nums">
              {compact.format(tick)}
            </span>
            <span className={cn('h-px flex-1', tick === 0 ? 'bg-slate-300' : 'bg-slate-100')} />
          </div>
        ))}

        <div className="absolute inset-y-0 end-0 start-12">
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
          >
            <defs>
              <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="rgb(139 92 246)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="rgb(139 92 246)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${id}-fill)`} />
            <path
              d={line}
              fill="none"
              stroke="rgb(124 58 237)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            {activePoint && active !== null ? (
              <line
                x1={x(active)}
                x2={x(active)}
                y1="0"
                y2="100"
                stroke="rgb(203 213 225)"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>

          {activePoint && active !== null ? (
            <span
              aria-hidden
              className="pointer-events-none absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-violet-600 ring-2 ring-white rtl:translate-x-1/2"
              style={{
                insetInlineStart: `${x(active)}%`,
                bottom: `${100 - y(activePoint.visitors)}%`,
              }}
            />
          ) : null}

          {/* One hit column per bucket, the full height of the chart. */}
          <div className="absolute inset-0 flex" onMouseLeave={() => setActive(null)}>
            {points.map((point, index) => (
              <button
                key={point.date}
                type="button"
                aria-label={`${bucketTitle(point.date, granularity)}: ${number.format(point.visitors)} visitors, ${number.format(point.pageViews)} page views`}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                className="h-full min-w-0 flex-1 cursor-default border-0 bg-transparent p-0 focus-visible:bg-violet-50/60 focus-visible:outline-none"
              />
            ))}
          </div>
        </div>

        {activePoint && active !== null ? (
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs whitespace-nowrap shadow-lg rtl:translate-x-1/2"
            style={{ insetInlineStart: `calc(3rem + (100% - 3rem) * ${(active + 0.5) / n})` }}
          >
            <p className="m-0 text-slate-500">{bucketTitle(activePoint.date, granularity)}</p>
            <p className="m-0 mt-0.5 font-semibold text-slate-900 tabular-nums">
              {number.format(activePoint.visitors)}{' '}
              {activePoint.visitors === 1 ? 'visitor' : 'visitors'}
            </p>
            <p className="m-0 text-slate-500 tabular-nums">
              {number.format(activePoint.pageViews)}{' '}
              {activePoint.pageViews === 1 ? 'page view' : 'page views'}
            </p>
          </div>
        ) : null}
      </div>

      <div aria-hidden className="flex ps-12">
        {points.map((point, index) => (
          <span
            key={point.date}
            className="min-w-0 flex-1 overflow-visible text-center text-[11px] whitespace-nowrap text-slate-400"
          >
            {index % every === 0 ? bucketLabel(point.date, granularity) : ''}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Visitors</th>
            <th scope="col">Page views</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <th scope="row">{bucketTitle(point.date, granularity)}</th>
              <td>{point.visitors}</td>
              <td>{point.pageViews}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
