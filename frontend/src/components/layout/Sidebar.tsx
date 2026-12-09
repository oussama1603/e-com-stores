'use client';

import { Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { ActiveIndicator, useActiveIndicator } from '../ui/ActiveIndicator';
import { ButtonLink } from '../ui/Button';
import { Logo } from './Logo';
import { MAIN_NAV } from './nav';

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const activeHref = MAIN_NAV.find((item) => item.isActive(pathname))?.href ?? '';
  const indicator = useActiveIndicator<HTMLDivElement>(activeHref);

  return (
    <>
      {/* Backdrop on small screens */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-slate-900/40 transition-opacity duration-(--motion-duration) ease-(--motion-ease) lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-50 flex w-64 flex-col border-e border-slate-200 bg-white',
          'transition-transform duration-(--motion-duration) ease-(--motion-ease) lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Link href="/dashboard" className="no-underline hover:no-underline" onClick={onClose}>
            <Logo />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-xs font-medium tracking-wide text-slate-400 uppercase">
            Workspace
          </p>
          <div ref={indicator.containerRef} className="relative">
            <ActiveIndicator
              box={indicator.box}
              animate={indicator.animate}
              variant="pill"
              className="rounded-lg bg-violet-50"
            />
            <ul className="relative flex flex-col gap-1">
              {MAIN_NAV.map((item) => {
                const active = item.isActive(pathname);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium no-underline transition-colors duration-(--motion-duration) ease-(--motion-ease) hover:no-underline',
                        active
                          ? 'text-violet-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                      )}
                    >
                      <Icon
                        className={cn(
                          'size-4.5 transition-colors duration-(--motion-duration)',
                          active ? 'text-violet-600' : 'text-slate-400',
                        )}
                      />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="p-4">
          <div className="rounded-xl bg-gradient-to-br from-violet-600 to-violet-900 p-4 text-white">
            <Sparkles className="mb-2 size-5 text-violet-200" aria-hidden />
            <p className="text-sm font-semibold">Launch a new store</p>
            <p className="mt-1 text-xs text-violet-100">
              Pick a name and a language. Your storefront is ready instantly.
            </p>
            <ButtonLink
              href="/stores/new"
              size="sm"
              variant="outline"
              onClick={onClose}
              className="mt-3 w-full border-white bg-white text-violet-700 hover:bg-violet-50"
            >
              Create store
            </ButtonLink>
          </div>
        </div>
      </aside>
    </>
  );
}
