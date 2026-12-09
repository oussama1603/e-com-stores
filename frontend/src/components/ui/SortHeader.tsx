import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

/**
 * A table header that sorts by its column through the URL. Clicking the active
 * column flips the direction; another column starts with `defaultOrder`.
 */
export function SortHeader({
  label,
  column,
  currentSort,
  currentOrder,
  pathname,
  baseParams,
  defaultOrder = 'asc',
  align = 'start',
  className,
}: {
  label: string;
  column: string;
  currentSort: string;
  currentOrder: 'asc' | 'desc';
  pathname: string;
  baseParams: Record<string, string>;
  defaultOrder?: 'asc' | 'desc';
  align?: 'start' | 'end';
  className?: string;
}) {
  const active = currentSort === column;
  const nextOrder = active ? (currentOrder === 'asc' ? 'desc' : 'asc') : defaultOrder;
  const params = new URLSearchParams(baseParams);
  params.set('sort', column);
  params.set('order', nextOrder);
  params.delete('page');

  const Icon = !active ? ArrowUpDown : currentOrder === 'asc' ? ArrowUp : ArrowDown;

  return (
    <th
      scope="col"
      aria-sort={active ? (currentOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={cn(
        'px-4 py-3 font-medium',
        align === 'end' ? 'text-end' : 'text-start',
        className,
      )}
    >
      <Link
        href={`${pathname}?${params.toString()}`}
        scroll={false}
        className={cn(
          'inline-flex items-center gap-1 no-underline hover:text-slate-900 hover:no-underline',
          active ? 'text-slate-900' : 'text-slate-500',
          align === 'end' && 'flex-row-reverse',
        )}
      >
        {label}
        <Icon
          className={cn('size-3.5', active ? 'text-violet-600' : 'text-slate-300')}
          aria-hidden
        />
      </Link>
    </th>
  );
}
