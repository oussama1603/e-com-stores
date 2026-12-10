import {
  getStatsRange,
  type ApiSuccess,
  type OwnerStats,
  type VisitorStats,
} from '@multistore/shared';
import { AlertTriangle, Package, Plus, ShoppingBag, Store, Truck, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BarList, DashboardPanel, Delta, KpiCard, RangeTabs } from '@/components/dashboard/parts';
import { RecentOrders } from '@/components/dashboard/RecentOrders';
import { SalesChart } from '@/components/dashboard/SalesChart';
import { VisitorsSection } from '@/components/dashboard/VisitorsSection';
import { StoreStatusBadge } from '@/components/stores/StoreBadges';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/cn';
import { formatMoney, formatNumber, plural } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { serverFetch } from '@/lib/server-api';
import { requireUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const range = getStatsRange(typeof query.range === 'string' ? query.range : '30d');
  const [user, stats, visitors] = await Promise.all([
    requireUser(),
    serverFetch<ApiSuccess<OwnerStats>>(`/api/stores/stats?range=${range.key}`).then((r) => r.data),
    // The sales figures still show if the visitor figures cannot load.
    serverFetch<ApiSuccess<VisitorStats>>(`/api/stores/visitors?range=${range.key}`)
      .then((r) => r.data)
      .catch(() => null),
  ]);
  const firstName = user.name.split(' ')[0] ?? user.name;
  const createButton = (
    <ButtonLink href="/stores/new" icon={<Plus className="size-4" />}>
      Create store
    </ButtonLink>
  );

  if (stats.totalStores === 0) {
    return (
      <>
        <PageHeader
          title={`Welcome, ${firstName}`}
          description="An overview of every store you manage."
        />
        <EmptyState
          icon={<Store />}
          title="Create your first store"
          description="Your sales, orders and stock across all of your stores will appear here."
          action={createButton}
        />
      </>
    );
  }

  const [mainRevenue, ...otherRevenue] = stats.revenueByCurrency;
  const storesWithSales = stats.stores.filter((s) => s.orders > 0);

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={`${plural(stats.totalStores, 'store')}, ${formatNumber(stats.activeStores)} open to customers.`}
        actions={createButton}
      />

      <div className="flex flex-col gap-6">
        <RangeTabs current={stats.range} basePath="/dashboard" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            style={stagger(0)}
            label="Revenue"
            icon={<Wallet />}
            value={mainRevenue ? formatMoney(mainRevenue.revenue, mainRevenue.currency) : '0'}
            footer={
              mainRevenue ? (
                <div className="flex flex-col gap-1">
                  <Delta current={mainRevenue.revenue} previous={mainRevenue.previousRevenue} />
                  {otherRevenue.length > 0 ? (
                    <p className="m-0 text-xs text-slate-500">
                      Also {otherRevenue.map((r) => formatMoney(r.revenue, r.currency)).join(', ')}.
                      Currencies are not added together.
                    </p>
                  ) : null}
                </div>
              ) : (
                <span className="text-xs text-slate-400">No sales in this period</span>
              )
            }
          />
          <KpiCard
            style={stagger(1)}
            label="Orders"
            icon={<ShoppingBag />}
            value={formatNumber(stats.totals.orders)}
            footer={<Delta current={stats.totals.orders} previous={stats.previous.orders} />}
          />
          <KpiCard
            style={stagger(2)}
            label="Items sold"
            icon={<Package />}
            value={formatNumber(stats.totals.itemsSold)}
            footer={<Delta current={stats.totals.itemsSold} previous={stats.previous.itemsSold} />}
          />
          <KpiCard
            style={stagger(3)}
            label="Needs attention"
            icon={<AlertTriangle />}
            value={formatNumber(stats.totals.toFulfil)}
            footer={
              <span className="flex flex-col gap-0.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Truck className="size-3" aria-hidden />
                  {stats.totals.toFulfil === 1 ? 'order' : 'orders'} to ship
                </span>
                <span>{plural(stats.totals.lowStock, 'product')} low on stock</span>
              </span>
            }
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <DashboardPanel
            style={stagger(4)}
            className="xl:col-span-2"
            title="Orders over time"
            description={`All stores, ${range.label.toLowerCase()}, by ${stats.granularity}. Revenue is shown per store because currencies differ.`}
          >
            <SalesChart
              points={stats.series}
              granularity={stats.granularity}
              measure="orders"
              label={`Orders by ${stats.granularity} across all stores`}
            />
          </DashboardPanel>

          <DashboardPanel
            style={stagger(5)}
            title="Orders by store"
            description="Share of this period's orders."
          >
            <BarList
              empty="No orders in this period."
              rows={storesWithSales.map((store) => ({
                key: store.id,
                label: (
                  <Link
                    href={`/stores/${store.id}?range=${stats.range}`}
                    className="text-slate-800 no-underline hover:underline"
                  >
                    {store.name}
                  </Link>
                ),
                value: store.orders,
                display: formatNumber(store.orders),
              }))}
            />
          </DashboardPanel>
        </div>

        {visitors ? (
          <VisitorsSection
            stats={visitors}
            liveEndpoint="/api/stores/visitors/live"
            rangeLabel={range.label}
            perStore
            firstStagger={6}
          />
        ) : null}

        <DashboardPanel
          style={stagger(6)}
          title="Stores"
          description="Each store's revenue is in its own currency."
        >
          <div className="-mx-5 overflow-x-auto overflow-y-hidden">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-start text-xs font-medium text-slate-500">
                  <th scope="col" className="px-5 py-2 text-start font-medium">
                    Store
                  </th>
                  <th scope="col" className="px-3 py-2 text-end font-medium">
                    Orders
                  </th>
                  <th scope="col" className="px-3 py-2 text-end font-medium">
                    Revenue
                  </th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">
                    vs previous
                  </th>
                  <th scope="col" className="px-3 py-2 text-end font-medium">
                    To ship
                  </th>
                  <th scope="col" className="px-5 py-2 text-end font-medium">
                    Low stock
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.stores.map((store) => (
                  <tr
                    key={store.id}
                    className="group relative border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/stores/${store.id}?range=${stats.range}`}
                          className="truncate font-medium text-slate-900 no-underline after:absolute after:inset-0 hover:no-underline"
                          dir="auto"
                        >
                          {store.name}
                        </Link>
                        <StoreStatusBadge status={store.status} />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-end tabular-nums">
                      {formatNumber(store.orders)}
                    </td>
                    <td className="px-3 py-3 text-end font-medium whitespace-nowrap text-slate-900 tabular-nums">
                      {formatMoney(store.revenue, store.currency)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Delta current={store.revenue} previous={store.previousRevenue} compact />
                    </td>
                    <td
                      className={cn(
                        'px-3 py-3 text-end tabular-nums',
                        store.toFulfil > 0 ? 'font-medium text-slate-900' : 'text-slate-400',
                      )}
                    >
                      {formatNumber(store.toFulfil)}
                    </td>
                    <td
                      className={cn(
                        'px-5 py-3 text-end tabular-nums',
                        store.lowStock > 0 ? 'font-medium text-amber-700' : 'text-slate-400',
                      )}
                    >
                      {formatNumber(store.lowStock)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DashboardPanel>

        <DashboardPanel style={stagger(7)} title="Recent orders" description="Across all stores.">
          <RecentOrders
            orders={stats.recentOrders}
            storeIdOf={(order) => stats.recentOrders.find((o) => o.id === order.id)?.storeId ?? ''}
            storeNameOf={(order) =>
              stats.recentOrders.find((o) => o.id === order.id)?.storeName ?? ''
            }
          />
        </DashboardPanel>
      </div>
    </>
  );
}
