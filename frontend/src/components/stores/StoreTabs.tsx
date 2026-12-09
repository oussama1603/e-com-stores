'use client';

import { LayoutDashboard, Package, Settings, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

interface Tab {
  label: string;
  /** Path after /stores/[storeId]. */
  segment: string;
  icon: LucideIcon;
}

// An orders tab is added in the dashboards stage.
const TABS: Tab[] = [
  { label: 'Overview', segment: '', icon: LayoutDashboard },
  { label: 'Products', segment: '/products', icon: Package },
  { label: 'Settings', segment: '/settings', icon: Settings },
];

export function StoreTabs({ storeId }: { storeId: string }) {
  const pathname = usePathname();
  const base = `/stores/${storeId}`;

  return (
    <nav aria-label="Store sections" className="-mb-px flex gap-1 overflow-x-auto">
      {TABS.map(({ label, segment, icon: Icon }) => {
        const href = `${base}${segment}`;
        const active = segment === '' ? pathname === base : pathname.startsWith(href);
        return (
          <Link
            key={label}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap no-underline transition-colors duration-150 hover:no-underline',
              active
                ? 'border-violet-600 text-violet-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
