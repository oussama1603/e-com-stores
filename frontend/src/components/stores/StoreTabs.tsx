'use client';

import {
  LayoutDashboard,
  Package,
  Palette,
  Settings,
  ShoppingBag,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ActiveIndicator, useActiveIndicator } from '@/components/ui/ActiveIndicator';
import { cn } from '@/lib/cn';

interface Tab {
  label: string;
  /** Path after /stores/[storeId]. */
  segment: string;
  icon: LucideIcon;
}

const TABS: Tab[] = [
  { label: 'Overview', segment: '', icon: LayoutDashboard },
  { label: 'Orders', segment: '/orders', icon: ShoppingBag },
  { label: 'Customers', segment: '/customers', icon: Users },
  { label: 'Products', segment: '/products', icon: Package },
  { label: 'Design', segment: '/design', icon: Palette },
  { label: 'Shipping & payments', segment: '/checkout', icon: Truck },
  { label: 'Settings', segment: '/settings', icon: Settings },
];

export function StoreTabs({ storeId }: { storeId: string }) {
  const pathname = usePathname();
  const base = `/stores/${storeId}`;
  const indicator = useActiveIndicator<HTMLElement>(pathname);

  return (
    <nav
      ref={indicator.containerRef}
      aria-label="Store sections"
      className="relative -mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <ActiveIndicator
        box={indicator.box}
        animate={indicator.animate}
        variant="underline"
        className="bg-violet-600"
      />
      {TABS.map(({ label, segment, icon: Icon }) => {
        const href = `${base}${segment}`;
        const active = segment === '' ? pathname === base : pathname.startsWith(href);
        return (
          <Link
            key={label}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap no-underline transition-colors duration-(--motion-duration) ease-(--motion-ease) hover:no-underline',
              active
                ? 'border-transparent text-violet-700'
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
