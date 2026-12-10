'use client';

import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import { useCart } from './CartProvider';
import { StoreLogo } from './StoreLogo';
import { useStorefront } from './StorefrontProvider';
import { container, sfInput } from './ui';

function SearchForm({ onDone, className }: { onDone?: () => void; className?: string }) {
  const { messages, href } = useStorefront();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `${href('/products')}?q=${encodeURIComponent(q)}` : href('/products'));
    onDone?.();
  };

  return (
    <form role="search" onSubmit={submit} className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-(--sf-muted)"
        aria-hidden
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={messages.common.searchPlaceholder}
        aria-label={messages.common.search}
        className={cn(sfInput, 'h-10 ps-9 text-(--sf-text)')}
      />
    </form>
  );
}

export function StoreHeader() {
  const { store, messages, href } = useStorefront();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { header } = store.theme;
  const isActive = (path: string) => {
    const target = href(path).replace(/\/$/, '') || '/';
    const current = pathname.replace(/\/$/, '') || '/';
    return path === '/' ? current === target : current.startsWith(target);
  };
  // A colored bar (brand color or dark) uses its own text color, set as --hd-fg and --hd-bg.
  const onPrimary = header.style !== 'light';
  const barColors =
    header.style === 'dark'
      ? { '--hd-bg': 'var(--sf-text)', '--hd-fg': 'var(--sf-bg)' }
      : { '--hd-bg': 'var(--sf-primary)', '--hd-fg': 'var(--sf-on-primary)' };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const nav = [
    { label: messages.common.home, path: '/' },
    { label: messages.common.shop, path: '/products' },
    { label: messages.common.contact, path: '/contact' },
  ];

  const linkClass = cn(
    'group relative py-1 text-sm font-medium no-underline transition-colors hover:no-underline',
    onPrimary
      ? 'text-(--hd-fg) opacity-90 hover:opacity-100'
      : 'text-(--sf-text) hover:text-(--sf-primary)',
  );

  const iconButton = cn(
    'relative inline-flex size-10 items-center justify-center rounded-(--sf-radius) no-underline transition-colors hover:no-underline',
    onPrimary
      ? 'text-(--hd-fg) hover:bg-white/15'
      : 'text-(--sf-text) hover:bg-(--sf-primary-soft)',
  );

  const cartLabel = `${messages.common.cart} (${count})`;
  const cartLink = (
    <Link href={href('/cart')} className={iconButton} aria-label={cartLabel}>
      <ShoppingBag className="size-5" aria-hidden />
      {count > 0 && (
        <span
          key={count}
          className={cn(
            'pop-in absolute -end-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold',
            onPrimary ? 'bg-(--hd-fg) text-(--hd-bg)' : 'bg-(--sf-primary) text-(--sf-on-primary)',
          )}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );

  const menuButton = (extra?: string) => (
    <button
      type="button"
      className={cn(iconButton, 'cursor-pointer border-0 bg-transparent', extra)}
      aria-label={messages.common.openMenu}
      aria-expanded={open}
      aria-controls="store-menu"
      onClick={() => setOpen((v) => !v)}
    >
      {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
    </button>
  );

  const logo = (
    <Link
      href={href('/')}
      className={cn(
        'flex min-w-0 items-center no-underline hover:no-underline',
        onPrimary ? 'text-(--hd-fg)' : 'text-(--sf-text)',
      )}
    >
      <StoreLogo store={store} />
    </Link>
  );

  const desktopNav = (
    <nav aria-label={messages.common.menu} className="hidden items-center gap-7 md:flex">
      {nav.map((item) => {
        const active = isActive(item.path);
        return (
          <Link
            key={item.path}
            href={href(item.path)}
            aria-current={active ? 'page' : undefined}
            className={cn(linkClass, active && !onPrimary && 'text-(--sf-primary)')}
          >
            {item.label}
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-0 -bottom-0.5 h-0.5 origin-center rounded-full transition-transform duration-300 ease-out',
                onPrimary ? 'bg-(--hd-fg)' : 'bg-(--sf-primary)',
                active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
              )}
            />
          </Link>
        );
      })}
    </nav>
  );

  return (
    <header
      style={onPrimary ? (barColors as CSSProperties) : undefined}
      className={cn(
        'z-40 border-b',
        header.sticky && 'sticky top-0',
        onPrimary
          ? 'border-transparent bg-(--hd-bg) text-(--hd-fg)'
          : 'border-(--sf-border) bg-(--sf-surface)/95 backdrop-blur',
      )}
    >
      {header.layout === 'bar' ? (
        <div className={cn(container, 'flex h-12 items-center gap-6')}>
          <div className="flex min-w-0 flex-1 items-center">{logo}</div>
          <nav aria-label={messages.common.menu} className="hidden items-center gap-8 md:flex">
            {nav.map((item) => (
              <Link
                key={item.path}
                href={href(item.path)}
                aria-current={isActive(item.path) ? 'page' : undefined}
                className={cn(
                  'text-xs no-underline transition-opacity hover:no-underline',
                  onPrimary ? 'text-(--hd-fg)' : 'text-(--sf-text)',
                  isActive(item.path) ? 'opacity-100' : 'opacity-75 hover:opacity-100',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-1 items-center justify-end gap-1">
            {header.showSearch && (
              <Link
                href={href('/products')}
                className={iconButton}
                aria-label={messages.common.search}
              >
                <Search className="size-4" aria-hidden />
              </Link>
            )}
            {cartLink}
            {menuButton('md:hidden')}
          </div>
        </div>
      ) : header.layout === 'centered' ? (
        <div className={container}>
          <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex items-center">{menuButton('md:hidden')}</div>
            {logo}
            <div className="flex items-center justify-end gap-1">{cartLink}</div>
          </div>
          <div className="hidden items-center justify-center gap-8 pb-3 md:flex">
            {desktopNav}
            {header.showSearch && <SearchForm className="w-64" />}
          </div>
        </div>
      ) : (
        <div className={cn(container, 'flex h-16 items-center gap-6')}>
          {logo}
          {header.layout === 'classic' && desktopNav}
          <div className="ms-auto flex items-center gap-1">
            {header.showSearch && header.layout === 'classic' && (
              <SearchForm className="me-2 hidden w-56 lg:block" />
            )}
            {cartLink}
            {menuButton(header.layout === 'classic' ? 'md:hidden' : undefined)}
          </div>
        </div>
      )}

      {open && (
        <div
          id="store-menu"
          className="enter-up border-t border-(--sf-border) bg-(--sf-surface) text-(--sf-text) shadow-sm"
        >
          <div className={cn(container, 'flex flex-col gap-1 py-4')}>
            {header.showSearch && <SearchForm onDone={() => setOpen(false)} className="mb-3" />}
            {nav.map((item) => (
              <Link
                key={item.path}
                href={href(item.path)}
                onClick={() => setOpen(false)}
                className="rounded-(--sf-radius) px-3 py-2.5 text-base font-medium text-(--sf-text) no-underline hover:bg-(--sf-primary-soft) hover:no-underline"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
