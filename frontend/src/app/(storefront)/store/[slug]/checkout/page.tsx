import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/storefront/CheckoutForm';
import { WilayaCheckoutForm } from '@/components/storefront/WilayaCheckoutForm';
import { getStorefront } from '@/lib/storefront-api';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage({ params }: Props) {
  const { store } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return null;
  // DZD stores deliver per wilaya instead of using shipping methods.
  return store.wilayaRates ? <WilayaCheckoutForm /> : <CheckoutForm />;
}
