import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AddressBook } from '@/components/storefront/account/AddressBook';
import { fetchCustomerAddresses, getCustomer, getStorefront } from '@/lib/storefront-api';
import { storeHref } from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.account.addresses, robots: { index: false } };
}

export default async function AccountAddressesPage({ params }: Props) {
  const { store, basePath } = await getStorefront((await params).slug);
  const [customer, addresses] = await Promise.all([
    getCustomer(store),
    fetchCustomerAddresses(store),
  ]);
  if (!customer || !addresses) redirect(storeHref(basePath, '/account/login'));
  return <AddressBook addresses={addresses} customerName={customer.name} />;
}
