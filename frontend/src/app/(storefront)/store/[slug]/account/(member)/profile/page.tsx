import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileForms } from '@/components/storefront/account/ProfileForms';
import { getCustomer, getStorefront } from '@/lib/storefront-api';
import { storeHref } from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.account.profile, robots: { index: false } };
}

export default async function AccountProfilePage({ params }: Props) {
  const { store, basePath } = await getStorefront((await params).slug);
  const customer = await getCustomer(store);
  if (!customer) redirect(storeHref(basePath, '/account/login'));
  return <ProfileForms customer={customer} />;
}
