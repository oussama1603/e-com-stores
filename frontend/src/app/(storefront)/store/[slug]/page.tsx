import type { Metadata } from 'next';
import { HomeSections } from '@/components/storefront/HomeSections';
import { fetchCategories, fetchProducts, getStorefront } from '@/lib/storefront-api';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function StoreHomePage({ params }: { params: Promise<{ slug: string }> }) {
  const sf = await getStorefront((await params).slug);
  if (sf.store.status === 'INACTIVE') return null;

  const sections = sf.store.theme.sections.filter((s) => s.enabled);
  const productLimit = Math.max(
    1,
    ...sections.map((s) => (s.type === 'featuredProducts' ? s.limit : 1)),
  );
  const [categories, products] = await Promise.all([
    sections.some((s) => s.type === 'categories') ? fetchCategories(sf.store) : [],
    fetchProducts(sf.store, new URLSearchParams({ pageSize: String(productLimit) })).then(
      (r) => r.data,
    ),
  ]);

  return <HomeSections sf={sf} categories={categories} products={products} />;
}
