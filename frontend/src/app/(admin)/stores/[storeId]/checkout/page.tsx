import { usesWilayaDelivery, type ApiSuccess, type PaymentCapabilities } from '@multistore/shared';
import { PaymentSettingsCard } from '@/components/checkout-settings/PaymentSettingsCard';
import { ShippingMethodsCard } from '@/components/checkout-settings/ShippingMethodsCard';
import { WilayaPricesCard } from '@/components/checkout-settings/WilayaPricesCard';
import { serverFetch } from '@/lib/server-api';
import { getStore } from '@/lib/stores';

export const metadata = { title: 'Shipping & payments' };

export default async function CheckoutSettingsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const storeId = (await params).storeId;
  const [store, { data: capabilities }] = await Promise.all([
    getStore(storeId),
    serverFetch<ApiSuccess<PaymentCapabilities>>('/api/stores/payment-capabilities'),
  ]);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      {/* Keyed by updatedAt so each card picks up saved values after a refresh. */}
      <PaymentSettingsCard
        key={`payments-${store.updatedAt}`}
        storeId={store.id}
        payments={store.settings.payments}
        stripeReady={capabilities.stripe}
      />
      {usesWilayaDelivery(store.currency) ? (
        <WilayaPricesCard
          key={`wilaya-${store.updatedAt}`}
          storeId={store.id}
          overrides={store.settings.wilayaDelivery}
        />
      ) : (
        <ShippingMethodsCard
          storeId={store.id}
          currency={store.currency}
          methods={store.shippingMethods}
        />
      )}
    </div>
  );
}
