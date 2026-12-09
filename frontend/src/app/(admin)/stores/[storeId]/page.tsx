import { getLanguage } from '@multistore/shared';
import { BarChart3, CalendarDays, Globe2, Package, ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, formatNumber } from '@/lib/format';
import { getStore } from '@/lib/stores';

// The store layout's title template only applies to nested segments, not to this page.
export async function generateMetadata({ params }: { params: Promise<{ storeId: string }> }) {
  const store = await getStore((await params).storeId);
  return { title: { absolute: `Overview | ${store.name} | Multistore` } };
}

export default async function StoreOverviewPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const store = await getStore((await params).storeId);
  const language = getLanguage(store.language);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={formatNumber(store.productCount)} icon={<Package />} />
        <StatCard label="Orders" value={formatNumber(store.orderCount)} icon={<ShoppingBag />} />
        <StatCard
          label="Language"
          value={language.name}
          hint={language.dir === 'rtl' ? 'Right-to-left storefront' : 'Left-to-right storefront'}
          icon={<Globe2 />}
        />
        <StatCard
          label="Created"
          value={formatDate(store.createdAt)}
          hint={`Currency: ${store.currency}`}
          icon={<CalendarDays />}
        />
      </div>

      {/* Replaced by revenue, sales charts and recent orders in the dashboards stage. */}
      <EmptyState
        icon={<BarChart3 />}
        title="Sales analytics are coming soon"
        description="Revenue, sales over time, top products and recent orders for this store will appear here."
      />
    </div>
  );
}
