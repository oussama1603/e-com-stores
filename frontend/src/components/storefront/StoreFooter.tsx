import { interpolate } from '@multistore/shared';
import { Mail, MapPin, Phone } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { Storefront } from '@/lib/storefront-api';
import { PAGE_URL_SLUGS, storeHref } from '@/lib/storefront-format';
import { StoreLogo } from './StoreLogo';
import { container, headingFont } from './ui';

export function StoreFooter({ sf }: { sf: Storefront }) {
  const { store, messages, basePath } = sf;
  const dark = store.theme.footer.style === 'dark';
  const columns = store.theme.footer.layout === 'columns';
  const href = (path: string) => storeHref(basePath, path);

  const muted = dark ? 'text-white/65' : 'text-(--sf-muted)';
  const link = cn(
    'text-sm no-underline hover:no-underline',
    dark ? 'text-white/75 hover:text-white' : 'text-(--sf-muted) hover:text-(--sf-primary)',
  );

  const shopLinks = [
    { label: messages.common.home, path: '/' },
    { label: messages.common.shop, path: '/products' },
    { label: messages.common.cart, path: '/cart' },
    { label: messages.footer.contact, path: '/contact' },
  ];
  const pageLinks = store.pages.map((page) => ({
    label: page.title,
    path: `/pages/${PAGE_URL_SLUGS[page.key]}`,
  }));
  const { contact } = store;
  const copyright = interpolate(messages.footer.rights, {
    year: new Date().getUTCFullYear(),
    store: store.name,
  });

  return (
    <footer
      className={cn(
        'mt-auto border-t',
        dark
          ? 'border-transparent bg-slate-900 text-white'
          : 'border-(--sf-border) bg-(--sf-surface) text-(--sf-text)',
      )}
    >
      {columns ? (
        <div className={cn(container, 'grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4')}>
          <div className="space-y-3">
            <StoreLogo store={store} />
            {(contact.email || contact.phone || contact.address) && (
              <ul className={cn('space-y-2 text-sm', muted)}>
                {contact.email && (
                  <li className="flex items-center gap-2">
                    <Mail className="size-4 shrink-0" aria-hidden />
                    <a href={`mailto:${contact.email}`} className={link} dir="ltr">
                      {contact.email}
                    </a>
                  </li>
                )}
                {contact.phone && (
                  <li className="flex items-center gap-2">
                    <Phone className="size-4 shrink-0" aria-hidden />
                    <span dir="ltr">{contact.phone}</span>
                  </li>
                )}
                {contact.address && (
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="whitespace-pre-line">{contact.address}</span>
                  </li>
                )}
              </ul>
            )}
          </div>
          <FooterColumn title={messages.footer.shop} links={shopLinks} href={href} link={link} />
          {pageLinks.length > 0 && (
            <FooterColumn
              title={messages.footer.information}
              links={pageLinks}
              href={href}
              link={link}
            />
          )}
        </div>
      ) : (
        <div className={cn(container, 'flex flex-col items-center gap-4 py-10 text-center')}>
          <StoreLogo store={store} />
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {[...shopLinks.slice(1, 2), ...pageLinks, shopLinks[3]!].map((item) => (
              <Link key={item.path} href={href(item.path)} className={link}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
      <div className={cn('border-t', dark ? 'border-white/10' : 'border-(--sf-border)')}>
        <p className={cn(container, 'py-5 text-xs', muted, !columns && 'text-center')}>
          &copy; {copyright}
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
  href,
  link,
}: {
  title: string;
  links: { label: string; path: string }[];
  href: (path: string) => string;
  link: string;
}) {
  return (
    <div>
      <h2 className={cn(headingFont, 'mb-4 text-sm font-semibold')}>{title}</h2>
      <ul className="space-y-2.5">
        {links.map((item) => (
          <li key={item.path}>
            <Link href={href(item.path)} className={link}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
