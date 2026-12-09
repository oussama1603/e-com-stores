import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { ProductForm } from '@/components/products/ProductForm';
import { getProduct, listCategories } from '@/lib/products';
import { getStore } from '@/lib/stores';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ storeId: string; productId: string }>;
}) {
  const { storeId, productId } = await params;
  const product = await getProduct(storeId, productId);
  return { title: `Edit ${product.name}` };
}

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ storeId: string; productId: string }>;
}) {
  const { storeId, productId } = await params;
  const [store, categories, product] = await Promise.all([
    getStore(storeId),
    listCategories(storeId),
    getProduct(storeId, productId),
  ]);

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
        <h2 className="text-xl font-semibold text-slate-900" dir="auto">
          Edit {product.name}
        </h2>
      </div>
      <ProductForm
        storeId={storeId}
        currency={store.currency}
        categories={categories}
        product={product}
      />
    </>
  );
}
