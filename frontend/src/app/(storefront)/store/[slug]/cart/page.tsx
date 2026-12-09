import type { Metadata } from 'next';
import { CartView } from '@/components/storefront/CartView';
import { getStorefront } from '@/lib/storefront-api';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { messages } = await getStorefront((await params).slug);
  return { title: messages.cart.title, robots: { index: false } };
}

export default async function CartPage({ params }: Props) {
  const { store } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return null;
  return <CartView />;
}
