import type { ApiSuccess, SheetCapabilities } from '@multistore/shared';
import { OrderSheetCard } from '@/components/order-sheets/OrderSheetCard';
import { StoreContactCard } from '@/components/stores/StoreContactCard';
import { StoreDangerZone } from '@/components/stores/StoreDangerZone';
import { StoreDomainCard } from '@/components/stores/StoreDomainCard';
import { StoreLogoCard } from '@/components/stores/StoreLogoCard';
import { StorePagesCard } from '@/components/stores/StorePagesCard';
import { StoreTrackingCard } from '@/components/stores/StoreTrackingCard';
import { StoreSettingsForm } from '@/components/stores/StoreSettingsForm';
import { serverFetch } from '@/lib/server-api';
import { getStorefrontConfig } from '@/lib/storefront';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Settings' };

export default async function StoreSettingsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const storeId = (await params).storeId;
  const [store, sheets] = await Promise.all([
    getStore(storeId),
    serverFetch<ApiSuccess<SheetCapabilities>>('/api/stores/sheet-capabilities')
      .then((r) => r.data)
      .catch(() => ({ available: false, serviceAccountEmail: null })),
  ]);

  const { rootDomain, protocol } = getStorefrontConfig();
  const dnsTarget = `${store.subdomain}.${rootDomain.replace(/:\d+$/, '')}`;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {/*
        Each card keeps its own saved values, so saving one card (which refreshes
        the page) does not reset unsaved edits in another. The pages card starts
        again after a language change, so its default texts follow the language.
      */}
      <StoreSettingsForm store={store} />
      <StoreLogoCard store={store} />
      <StoreContactCard store={store} />
      <StoreDomainCard store={store} dnsTarget={dnsTarget} protocol={protocol} />
      <StoreTrackingCard store={store} />
      <StorePagesCard key={`pages-${store.language}`} store={store} />
      <OrderSheetCard
        key={`sheet-${store.updatedAt}-${store.orderSheet?.connectedAt ?? 'none'}-${store.orderSheet?.lastErrorAt ?? ''}`}
        storeId={store.id}
        sheet={store.orderSheet}
        capabilities={sheets}
      />
      <StoreDangerZone store={store} />
    </div>
  );
}
