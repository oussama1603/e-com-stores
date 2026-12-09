import { StoreDangerZone } from '@/components/stores/StoreDangerZone';
import { StoreSettingsForm } from '@/components/stores/StoreSettingsForm';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Settings' };

export default async function StoreSettingsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const store = await getStore((await params).storeId);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {/* Keyed by updatedAt so the form picks up saved values after a refresh. */}
      <StoreSettingsForm key={store.updatedAt} store={store} />
      <StoreDangerZone store={store} />
    </div>
  );
}
