'use client';

import type { StoreSummary } from '@multistore/shared';
import {
  CalendarDays,
  LayoutDashboard,
  MoreHorizontal,
  Package,
  Settings,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import Dropdown from 'react-bootstrap/Dropdown';
import { formatDate, formatNumber } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { DeleteStoreDialog } from './DeleteStoreDialog';
import { LanguageBadge, StoreStatusBadge } from './StoreBadges';

const menuItem = 'flex items-center gap-2.5 text-sm no-underline hover:no-underline';

export function StoreCard({ store, index = 0 }: { store: StoreSummary; index?: number }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const href = `/stores/${store.id}`;

  return (
    <article
      style={stagger(index)}
      className="enter-up group relative flex flex-col rounded-xl border border-slate-200 bg-white shadow-card transition-[box-shadow,border-color] duration-200 hover:border-violet-200 hover:shadow-card-hover"
    >
      <div className="flex items-start gap-3 p-5 pb-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-base font-semibold text-violet-700">
          {store.name.trim().charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900">
            {/* The link's pseudo-element makes the whole card clickable. */}
            <Link
              href={href}
              className="text-slate-900 no-underline after:absolute after:inset-0 after:rounded-xl hover:no-underline"
              dir="auto"
            >
              {store.name}
            </Link>
          </h3>
          <p className="truncate text-sm text-slate-500">/store/{store.slug}</p>
        </div>

        {/* Sits above the card link so it stays clickable. */}
        <Dropdown align="end" className="relative z-10">
          <Dropdown.Toggle
            as="button"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-400 transition-colors after:hidden hover:bg-slate-100 hover:text-slate-700"
            aria-label={`Actions for ${store.name}`}
          >
            <MoreHorizontal className="size-5" />
          </Dropdown.Toggle>
          <Dropdown.Menu className="min-w-48">
            <Dropdown.Item as={Link} href={href} className={`${menuItem} text-slate-700`}>
              <LayoutDashboard className="size-4 text-slate-400" aria-hidden />
              Open dashboard
            </Dropdown.Item>
            <Dropdown.Item
              as={Link}
              href={`${href}/settings`}
              className={`${menuItem} text-slate-700`}
            >
              <Settings className="size-4 text-slate-400" aria-hidden />
              Settings
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Item
              as="button"
              onClick={() => setConfirmDelete(true)}
              className={`${menuItem} text-red-600`}
            >
              <Trash2 className="size-4" aria-hidden />
              Delete store
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>

      <div className="flex flex-wrap gap-2 px-5">
        <StoreStatusBadge status={store.status} />
        <LanguageBadge language={store.language} />
      </div>

      {/* The date column keeps its natural width so it never overflows the card. */}
      <dl className="mt-5 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] border-t border-slate-100 text-sm">
        <div className="flex flex-col gap-0.5 px-4 py-3.5">
          <dt className="flex items-center gap-1.5 text-xs text-slate-500">
            <Package className="size-3.5" aria-hidden />
            Products
          </dt>
          <dd className="m-0 font-semibold text-slate-900">{formatNumber(store.productCount)}</dd>
        </div>
        <div className="flex flex-col gap-0.5 border-s border-slate-100 px-4 py-3.5">
          <dt className="flex items-center gap-1.5 text-xs text-slate-500">
            <ShoppingBag className="size-3.5" aria-hidden />
            Orders
          </dt>
          <dd className="m-0 font-semibold text-slate-900">{formatNumber(store.orderCount)}</dd>
        </div>
        <div className="flex flex-col gap-0.5 border-s border-slate-100 px-4 py-3.5">
          <dt className="flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarDays className="size-3.5" aria-hidden />
            Created
          </dt>
          <dd className="m-0 font-semibold whitespace-nowrap text-slate-900">
            {formatDate(store.createdAt)}
          </dd>
        </div>
      </dl>

      <DeleteStoreDialog
        store={store}
        show={confirmDelete}
        onHide={() => setConfirmDelete(false)}
      />
    </article>
  );
}
