'use client';

import { LogOut, MapPin, Package, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { accountClient } from '@/lib/storefront-client';
import { useStorefront } from '../StorefrontProvider';

/** Tabs of the account area and the sign-out button. */
export function AccountNav() {
  const { store, messages, href } = useStorefront();
  const m = messages.account;
  const pathname = usePathname();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  const items = [
    { path: '/account', label: m.orders, icon: Package },
    { path: '/account/addresses', label: m.addresses, icon: MapPin },
    { path: '/account/profile', label: m.profile, icon: UserRound },
  ];

  const signOut = async () => {
    setLeaving(true);
    try {
      await accountClient.logout(store.slug);
    } finally {
      router.replace(href('/'));
      router.refresh();
    }
  };

  const itemClass =
    'flex items-center gap-2.5 rounded-(--sf-radius) px-3 py-2.5 text-sm font-medium no-underline transition-colors hover:no-underline';

  return (
    <nav aria-label={m.title} className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ path, label, icon: Icon }) => {
        const active = pathname === href(path);
        return (
          <Link
            key={path}
            href={href(path)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              itemClass,
              'shrink-0',
              active
                ? 'bg-(--sf-primary-soft) text-(--sf-primary)'
                : 'text-(--sf-text) hover:bg-(--sf-primary-soft)',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={signOut}
        disabled={leaving}
        className={cn(
          itemClass,
          'shrink-0 cursor-pointer border-0 bg-transparent text-(--sf-muted) hover:bg-(--sf-primary-soft) hover:text-(--sf-text) disabled:opacity-60 lg:mt-2',
        )}
      >
        <LogOut className="size-4 rtl:-scale-x-100" aria-hidden />
        {m.signOut}
      </button>
    </nav>
  );
}
