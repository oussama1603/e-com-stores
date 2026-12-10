import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { ProductForm } from '@/components/products/ProductForm';
import { listCategories } from '@/lib/products';
import { getStore } from '@/lib/stores';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return { title: (await searchParams).type === 'pack' ? 'Add pack' : 'Add product' };
}

export default async function NewProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { storeId } = await params;
  const pack = (await searchParams).type === 'pack';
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
        <h2 className="text-xl font-semibold text-slate-900">
          {pack ? 'Add pack' : 'Add product'}
        </h2>
        {pack ? (
          <p className="mt-1 text-sm text-slate-500">
            Sell several of your products together for one price, such as three 10 ml perfumes.
          </p>
        ) : null}
      </div>
      <ProductForm
        storeId={storeId}
        currency={store.currency}
        categories={categories}
        pack={pack}
      />
    </>
  );
}
