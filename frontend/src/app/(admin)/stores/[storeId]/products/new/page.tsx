import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { ProductForm } from '@/components/products/ProductForm';
import { listCategories } from '@/lib/products';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Add product' };

export default async function NewProductPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const [store, categories] = await Promise.all([getStore(storeId), listCategories(storeId)]);

  return (
    <>
      <div className="mb-6">
        <Link
          href={`/stores/${storeId}/products`}
          className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-slate-500 no-underline hover:text-slate-800 hover:no-underline"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Products
        </Link>
        <h2 className="text-xl font-semibold text-slate-900">Add product</h2>
      </div>
      <ProductForm storeId={storeId} currency={store.currency} categories={categories} />
    </>
  );
}
