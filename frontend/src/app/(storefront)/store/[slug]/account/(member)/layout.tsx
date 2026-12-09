import { interpolate } from '@multistore/shared';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AccountNav } from '@/components/storefront/account/AccountNav';
import { container, headingFont } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { getCustomer, getStorefront } from '@/lib/storefront-api';
import { storeHref } from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string }>; children: ReactNode };

/** Pages for signed-in customers. Guests are sent to the sign-in page. */
export default async function AccountLayout({ params, children }: Props) {
  const { store, messages, basePath } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return null;
  const customer = await getCustomer(store);
  if (!customer) redirect(storeHref(basePath, '/account/login'));
  const m = messages.account;

  return (
    <div className={cn(container, 'py-10 sm:py-12')}>
      <p className="text-sm text-(--sf-muted)">{m.title}</p>
      <h1 className={cn(headingFont, 'mt-1 text-3xl font-semibold tracking-tight')} dir="auto">
        {interpolate(m.hello, { name: customer.name })}
      </h1>
      <p className="mt-1 text-sm text-(--sf-muted)">
        {interpolate(m.signedInAs, { email: customer.email })}
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
        <aside>
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
