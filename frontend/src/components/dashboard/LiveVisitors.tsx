'use client';

import type { ApiSuccess, LiveVisitors as LiveData } from '@multistore/shared';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { pageLabel } from './visitor-labels';

const REFRESH_MS = 10_000;
const number = new Intl.NumberFormat('en-US');

/**
 * Visitors in the shops right now, refreshed every 10 seconds while the tab
 * is visible: how many are online, pages opened minute by minute over the
 * last half hour, and what they are looking at.
 */
export function LiveVisitors({ endpoint, perStore }: { endpoint: string; perStore: boolean }) {
  const [data, setData] = useState<LiveData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    const load = async () => {
      window.clearTimeout(timer);
      if (document.visibilityState === 'visible') {
        try {
          const res = await api.get<ApiSuccess<LiveData>>(endpoint);
          if (!stopped) {
            setData(res.data);
            setFailed(false);
          }
        } catch {
          if (!stopped) setFailed(true);
        }
      }
      if (!stopped) timer = window.setTimeout(() => void load(), REFRESH_MS);
    };
    void load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [endpoint]);

  const minutes = data?.minutes ?? Array.from({ length: 30 }, () => 0);
  const maxMinute = Math.max(...minutes, 1);
  const lastHalfHour = minutes.reduce((sum, v) => sum + v, 0);

  return (
    <div className="flex h-full flex-col gap-5">
      <div>
        <p className="m-0 flex items-center gap-2 text-xs font-medium text-emerald-700">
          <span className="relative flex size-2.5" aria-hidden>
            <span
              className={cn(
                'absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75',
                data && data.online > 0 && 'motion-safe:animate-ping',
              )}
            />
            <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
          </span>
          Live · updates every 10 seconds
        </p>
        <p
          className="m-0 mt-2 text-4xl font-semibold tracking-tight text-slate-900 tabular-nums"
          aria-live="polite"
        >
          {data ? number.format(data.online) : '–'}
        </p>
        <p className="m-0 text-sm text-slate-500">
          {data?.online === 1 ? 'visitor' : 'visitors'} on {perStore ? 'your shops' : 'the shop'}{' '}
          right now
        </p>
        {failed ? (
          <p role="status" className="m-0 mt-1 text-xs text-amber-700">
            Could not refresh. Retrying…
          </p>
        ) : null}
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between text-xs text-slate-500">
          <span>Pages opened per minute</span>
          <span className="tabular-nums">{number.format(lastHalfHour)} in 30 min</span>
        </div>
        <div
          className="flex h-12 items-end gap-[2px]"
          role="img"
          aria-label={`Pages opened per minute over the last 30 minutes: ${minutes.join(', ')}`}
        >
          {minutes.map((views, i) => (
            <span
              key={i}
              title={`${29 - i === 0 ? 'This minute' : `${29 - i} min ago`}: ${views} ${views === 1 ? 'page' : 'pages'}`}
              className={cn(
                'min-w-0 flex-1 rounded-t-[3px]',
                views > 0 ? 'bg-violet-500' : 'bg-slate-100',
                i === minutes.length - 1 && views > 0 && 'bg-violet-700',
              )}
              style={{ height: views > 0 ? `max(${(views / maxMinute) * 100}%, 3px)` : '3px' }}
            />
          ))}
        </div>
        <div aria-hidden className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>30 min ago</span>
          <span>Now</span>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <p className="m-0 mb-2 text-xs font-medium text-slate-500">Looking at now</p>
        {data && data.pages.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {data.pages.map((page) => (
              <li
                key={`${page.storeName ?? ''}${page.path}`}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <span className="min-w-0 truncate text-slate-800" dir="auto">
                  {pageLabel(page)}
                  {page.storeName ? (
                    <span className="ms-1.5 text-xs text-slate-400">{page.storeName}</span>
                  ) : null}
                </span>
                <span className="shrink-0 font-medium text-slate-900 tabular-nums">
                  {number.format(page.visitors)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-slate-400">
            {data ? 'Nobody is browsing right now.' : 'Loading…'}
          </p>
        )}
      </div>
    </div>
  );
}
