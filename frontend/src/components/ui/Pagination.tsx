import type { PaginationMeta } from '@multistore/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';

/** Page numbers to show: first, last, and a window around the current page. */
function pageList(current: number, total: number): (number | 'gap')[] {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  for (const [i, page] of sorted.entries()) {
    const prev = sorted[i - 1];
    if (prev !== undefined && page - prev > 1) out.push('gap');
    out.push(page);
  }
  return out;
}

const itemBase =
  'flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-medium no-underline transition-colors duration-150 hover:no-underline';

/**
 * Link-based pagination: each page is a URL, so pages are shareable and work
 * with the browser's back button. `baseParams` are kept on every link.
 */
export function Pagination({
  meta,
  pathname,
  baseParams,
  itemLabel = ['result', 'results'],
}: {
  meta: PaginationMeta;
  pathname: string;
  baseParams: Record<string, string>;
  /** Singular and plural names of the items, e.g. ['store', 'stores']. */
  itemLabel?: [string, string];
}) {
  const { page, totalPages, total, pageSize } = meta;
  const href = (p: number) => {
    const params = new URLSearchParams(baseParams);
    if (p > 1) params.set('page', String(p));
    else params.delete('page');
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-sm text-slate-500">
        Showing <span className="font-medium text-slate-700">{formatNumber(from)}</span> to{' '}
        <span className="font-medium text-slate-700">{formatNumber(to)}</span> of{' '}
        <span className="font-medium text-slate-700">{formatNumber(total)}</span>{' '}
        {total === 1 ? itemLabel[0] : itemLabel[1]}
      </p>
      {totalPages > 1 ? (
        <ul className="flex items-center gap-1">
          <li>
            {page > 1 ? (
              <Link
                href={href(page - 1)}
                className={cn(itemBase, 'text-slate-600 hover:bg-slate-100')}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" />
              </Link>
            ) : (
              <span className={cn(itemBase, 'text-slate-300')} aria-hidden>
                <ChevronLeft className="size-4" />
              </span>
            )}
          </li>
          {pageList(page, totalPages).map((item, i) =>
            item === 'gap' ? (
              <li key={`gap-${i}`} className="px-1 text-sm text-slate-400" aria-hidden>
                ...
              </li>
            ) : (
              <li key={item}>
                <Link
                  href={href(item)}
                  aria-current={item === page ? 'page' : undefined}
                  className={cn(
                    itemBase,
                    item === page
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100',
                  )}
                >
                  {item}
                </Link>
              </li>
            ),
          )}
          <li>
            {page < totalPages ? (
              <Link
                href={href(page + 1)}
                className={cn(itemBase, 'text-slate-600 hover:bg-slate-100')}
                aria-label="Next page"
              >
                <ChevronRight className="size-4" />
              </Link>
            ) : (
              <span className={cn(itemBase, 'text-slate-300')} aria-hidden>
                <ChevronRight className="size-4" />
              </span>
            )}
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
