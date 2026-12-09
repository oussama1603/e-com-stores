import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/storefront/CheckoutForm';
import { WilayaCheckoutForm } from '@/components/storefront/WilayaCheckoutForm';
import { fetchCustomerAddresses, getCustomer, getStorefront } from '@/lib/storefront-api';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage({ params }: Props) {
  const { store } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return null;
  const [customer, addresses] = await Promise.all([
    getCustomer(store),
    fetchCustomerAddresses(store),
  ]);
  const account = customer ? { customer, addresses: addresses ?? [] } : null;
  // DZD stores deliver per wilaya instead of using shipping methods.
  return store.wilayaRates ? (
    <WilayaCheckoutForm account={account} />
  ) : (
    <CheckoutForm account={account} />
  );
}
