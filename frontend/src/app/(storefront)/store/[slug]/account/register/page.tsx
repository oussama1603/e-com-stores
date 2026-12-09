import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/storefront/account/AuthForm';
import { container } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { getCustomer, getStorefront } from '@/lib/storefront-api';
import { safeStorePath, storeHref } from '@/lib/storefront-format';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.account.registerTitle, robots: { index: false } };
}

export default async function AccountRegisterPage({ params, searchParams }: Props) {
  const { store, basePath } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return null;
  const next = safeStorePath((await searchParams).next);
  // Already signed in: go straight to where the visitor was heading.
  if (await getCustomer(store)) redirect(storeHref(basePath, next));

  return (
    <div className={cn(container, 'max-w-md py-12 sm:py-16')}>
      <AuthForm mode="register" next={next} />
    </div>
  );
}
