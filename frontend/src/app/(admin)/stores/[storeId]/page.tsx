import {
  getLanguage,
  getStatsRange,
  ORDER_STATUSES,
  THEME_FONTS,
  type ApiSuccess,
  type StoreStats,
  type VisitorStats,
} from '@multistore/shared';
import {
  CreditCard,
  ExternalLink,
  FileText,
  Globe2,
  Package,
  Palette,
  Receipt,
  ShoppingBag,
  Truck,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { BarList, DashboardPanel, Delta, KpiCard, RangeTabs } from '@/components/dashboard/parts';
import { RecentOrders } from '@/components/dashboard/RecentOrders';
import { SalesChart } from '@/components/dashboard/SalesChart';
import { VisitorsSection } from '@/components/dashboard/VisitorsSection';
import { ORDER_STATUS_LABELS } from '@/components/orders/OrderBadges';
import { ProductThumb } from '@/components/products/ProductThumb';
import { formatDate, formatMoney, formatNumber, plural } from '@/lib/format';
import { serverFetch } from '@/lib/server-api';
import { getStorefrontUrls } from '@/lib/storefront';
import { cn } from '@/lib/cn';
import { enterUp, stagger } from '@/lib/motion';
import { getStore } from '@/lib/stores';

// The store layout's title template only applies to nested segments, not to this page.
export async function generateMetadata({ params }: { params: Promise<{ storeId: string }> }) {
  const store = await getStore((await params).storeId);
  return { title: { absolute: `Overview | ${store.name} | Multistore` } };
}

function Panel({
  title,
  icon,
  index,
  children,
}: {
  title: string;
  icon: ReactNode;
  index: number;
  children: ReactNode;
}) {
  return (
    <section
      style={stagger(index)}
      className={cn(enterUp, 'rounded-xl border border-slate-200 bg-white p-5 shadow-card')}
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <span className="text-slate-400 [&>svg]:size-4" aria-hidden>
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function AddressRow({ label, url }: { label: string; url: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm font-medium text-slate-900" dir="ltr">
          {url.replace(/^https?:\/\//, '')}
        </p>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50 hover:no-underline"
      >
        Open
        <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </div>
  );
}

export default async function StoreOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ storeId }, query] = await Promise.all([params, searchParams]);
  const rangeKey = typeof query.range === 'string' ? query.range : '30d';
  const range = getStatsRange(rangeKey);
  const [store, stats, visitors] = await Promise.all([
    getStore(storeId),
    serverFetch<ApiSuccess<StoreStats>>(
      `/api/stores/${encodeURIComponent(storeId)}/stats?range=${range.key}`,
    ).then((r) => r.data),
    // The sales figures still show if the visitor figures cannot load.
    serverFetch<ApiSuccess<VisitorStats>>(
      `/api/stores/${encodeURIComponent(storeId)}/visitors?range=${range.key}`,
    )
      .then((r) => r.data)
      .catch(() => null),
  ]);
  const { totals, previous } = stats;
  const money = (value: number) => formatMoney(value, store.currency);
  const language = getLanguage(store.language);
  const urls = getStorefrontUrls(store);
  const justCreated = query.created === '1';

  const { theme, settings } = store;
  const fontLabel = (key: string) => THEME_FONTS.find((f) => f.key === key)?.label ?? key;
  const payments = [
    settings.payments.cashOnDelivery ? 'Cash on delivery' : null,
    settings.payments.stripe ? 'Card (Stripe)' : null,
  ].filter(Boolean);
  const activeShipping = store.shippingMethods.filter((m) => m.isActive);

  return (
    <div className="flex flex-col gap-6">
      {justCreated ? (
        <Alert tone="success" title="Your store is ready">
          {store.name} was created with its storefront in {language.name}, a purple and white theme,
          two shipping methods and cash on delivery. Add your first products to start selling.
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">Sales</h2>
        <RangeTabs current={stats.range} basePath={`/stores/${store.id}`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          style={stagger(0)}
          label="Revenue"
          value={money(totals.revenue)}
          icon={<Wallet />}
          footer={<Delta current={totals.revenue} previous={previous.revenue} />}
        />
        <KpiCard
          style={stagger(1)}
          label="Orders"
          value={formatNumber(totals.orders)}
          icon={<ShoppingBag />}
          footer={<Delta current={totals.orders} previous={previous.orders} />}
        />
        <KpiCard
          style={stagger(2)}
          label="Average order"
          value={money(totals.averageOrder)}
          icon={<Receipt />}
          footer={<Delta current={totals.averageOrder} previous={previous.averageOrder} />}
        />
        <KpiCard
          style={stagger(3)}
          label="Items sold"
          value={formatNumber(totals.itemsSold)}
          icon={<Package />}
          footer={<Delta current={totals.itemsSold} previous={previous.itemsSold} />}
        />
      </div>

      {stats.otherCurrencyOrders > 0 ? (
        <Alert tone="info">
          {plural(stats.otherCurrencyOrders, 'order')} in this period were placed in another
          currency before the store switched to {store.currency}. They count as orders but not in
          the revenue figures.
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardPanel
          style={stagger(4)}
          className="xl:col-span-2"
          title="Revenue over time"
          description={`${range.label}, by ${stats.granularity}. Cancelled and unpaid card orders are not counted.`}
        >
          <SalesChart
            points={stats.series}
            granularity={stats.granularity}
            measure="revenue"
            currency={store.currency}
            label={`Revenue by ${stats.granularity}, ${range.label.toLowerCase()}`}
          />
        </DashboardPanel>

        <DashboardPanel
          style={stagger(5)}
          title="Orders by status"
          description="Every order placed in this period."
          action={
            <Link
              href={`/stores/${store.id}/orders`}
              className="text-xs font-medium text-violet-700 no-underline hover:underline"
            >
              View orders
            </Link>
          }
        >
          <BarList
            empty="No orders in this period."
            rows={ORDER_STATUSES.filter((s) => stats.statusCounts[s] > 0).map((status) => ({
              key: status,
              label: ORDER_STATUS_LABELS[status],
              value: stats.statusCounts[status],
              display: formatNumber(stats.statusCounts[status]),
            }))}
          />
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Revenue by payment
            </h3>
            <BarList
              empty="No sales in this period."
              rows={(
                [
                  ['CASH_ON_DELIVERY', 'Cash on delivery'],
                  ['CARD', 'Card'],
                ] as const
              )
                .filter(([key]) => stats.payments[key].orders > 0)
                .map(([key, name]) => ({
                  key,
                  label: name,
                  value: stats.payments[key].revenue,
                  display: money(stats.payments[key].revenue),
                  hint: plural(stats.payments[key].orders, 'order'),
                }))}
            />
          </div>
        </DashboardPanel>
      </div>

      {visitors ? (
        <VisitorsSection
          stats={visitors}
          liveEndpoint={`/api/stores/${encodeURIComponent(store.id)}/visitors/live`}
          rangeLabel={range.label}
          perStore={false}
          firstStagger={6}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardPanel
          style={stagger(6)}
          title="Top products"
          description="By revenue in this period."
        >
          <BarList
            empty="No products sold in this period."
            rows={stats.topProducts.map((product) => ({
              key: product.productId ?? product.name,
              label: product.productId ? (
                <Link
                  href={`/stores/${store.id}/products/${product.productId}/edit`}
                  className="text-slate-800 no-underline hover:underline"
                >
                  {product.name}
                </Link>
              ) : (
                product.name
              ),
              value: product.revenue,
              display: money(product.revenue),
              hint: `× ${formatNumber(product.quantity)}`,
            }))}
          />
        </DashboardPanel>

        <DashboardPanel
          style={stagger(7)}
          title="Low stock"
          description={`Active products with ${stats.lowStockThreshold} or fewer left.`}
          action={
            stats.lowStock.length > 0 ? (
              <Link
                href={`/stores/${store.id}/products?lowStock=true`}
                className="text-xs font-medium text-violet-700 no-underline hover:underline"
              >
                View all
              </Link>
            ) : null
          }
        >
          {stats.lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Every product is well stocked.
            </p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {stats.lowStock.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/stores/${store.id}/products/${product.id}/edit`}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 text-inherit no-underline transition-colors hover:bg-slate-50 hover:no-underline"
                  >
                    <ProductThumb url={product.imageUrl} alt="" className="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-slate-800" dir="auto">
                        {product.name}
                      </span>
                      {product.sku ? (
                        <span className="block truncate text-xs text-slate-500">{product.sku}</span>
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                        product.stock === 0
                          ? 'bg-rose-50 text-rose-700 ring-rose-600/15'
                          : 'bg-amber-50 text-amber-800 ring-amber-600/20',
                      )}
                    >
                      {product.stock === 0 ? 'Out of stock' : `${product.stock} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashboardPanel>

        <DashboardPanel
          style={stagger(8)}
          className="lg:col-span-2"
          title="Recent orders"
          description={
            stats.toFulfil > 0
              ? `${plural(stats.toFulfil, 'order')} waiting to be shipped.`
              : 'Nothing waiting to be shipped.'
          }
        >
          <RecentOrders orders={stats.recentOrders} storeIdOf={() => store.id} />
        </DashboardPanel>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
        <h2 className="text-base font-semibold text-slate-900">Store setup</h2>
        <p className="text-sm text-slate-500">
          {plural(store.productCount, 'product')} · {language.name} storefront · {store.currency} ·
          created {formatDate(store.createdAt)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel index={9} title="Storefront" icon={<Globe2 />}>
          <div className="divide-y divide-slate-100">
            <AddressRow label="Store address" url={urls.primary} />
            <AddressRow label="Fallback address" url={urls.fallback} />
            {urls.custom ? <AddressRow label="Custom domain" url={urls.custom} /> : null}
          </div>
          {store.status === 'INACTIVE' ? (
            <p className="mt-2 text-sm text-slate-500">
              The store is inactive, so customers see a closed page. Turn it on in Settings.
            </p>
          ) : null}
        </Panel>

        <Panel index={10} title="Theme" icon={<Palette />}>
          <div className="flex items-center gap-4">
            <div className="flex shrink-0 overflow-hidden rounded-md border border-slate-200">
              {[
                theme.colors.primary,
                theme.colors.primaryHover,
                theme.colors.primarySoft,
                theme.colors.background,
                theme.colors.text,
              ].map((color, i) => (
                <span key={`${color}-${i}`} className="h-10 w-6" style={{ background: color }} />
              ))}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
              <dt className="text-slate-500">Fonts</dt>
              <dd className="m-0 text-slate-900">
                {fontLabel(theme.fonts.heading)}
                {theme.fonts.body !== theme.fonts.heading ? `, ${fontLabel(theme.fonts.body)}` : ''}
              </dd>
              <dt className="text-slate-500">Home page</dt>
              <dd className="m-0 text-slate-900">
                {theme.sections.filter((s) => s.enabled).length} sections
              </dd>
            </dl>
          </div>
        </Panel>

        <Panel index={11} title="Shipping" icon={<Truck />}>
          {activeShipping.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {activeShipping.map((method) => (
                <li key={method.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900" dir="auto">
                      {method.name}
                    </span>
                    {method.minDays !== null && method.maxDays !== null ? (
                      <span className="text-xs text-slate-500">
                        {method.minDays} to {method.maxDays} business days
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-sm font-medium text-slate-900">
                    {formatMoney(method.price, store.currency)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">No active shipping methods.</p>
          )}
        </Panel>

        <Panel index={12} title="Payments and pages" icon={<CreditCard />}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">Payments</dt>
            <dd className="m-0 text-slate-900">{payments.join(', ') || 'None'}</dd>
            <dt className="flex items-start gap-1.5 text-slate-500">
              <FileText className="mt-0.5 size-3.5" aria-hidden />
              Pages
            </dt>
            <dd className="m-0 text-slate-900" dir="auto">
              {Object.values(settings.pages)
                .map((p) => p.title)
                .join(', ')}
            </dd>
          </dl>
        </Panel>
      </div>
    </div>
  );
}
