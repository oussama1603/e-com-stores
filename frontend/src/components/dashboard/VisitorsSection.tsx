import type { VisitorStats } from '@multistore/shared';
import { Eye, Users } from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { stagger } from '@/lib/motion';
import { BarList, DashboardPanel, Delta } from './parts';
import { LiveVisitors } from './LiveVisitors';
import { VisitorsChart } from './VisitorsChart';
import { deviceLabel, pageLabel, sourceLabel } from './visitor-labels';

const percent = (part: number, whole: number) =>
  whole > 0 ? `${Math.round((part / whole) * 100)}%` : '0%';

/**
 * The Visitors part of a dashboard: who is in the shop now, visitors over the
 * range, the most viewed pages, where visitors come from and their devices.
 * `liveEndpoint` is polled by the live panel; `perStore` adds a by-store list.
 */
export function VisitorsSection({
  stats,
  liveEndpoint,
  rangeLabel,
  perStore,
  firstStagger,
}: {
  stats: VisitorStats;
  liveEndpoint: string;
  rangeLabel: string;
  perStore: boolean;
  firstStagger: number;
}) {
  const { totals, previous } = stats;
  const deviceTotal = stats.devices.reduce((sum, d) => sum + d.visitors, 0);
  const sourceTotal = stats.sources.reduce((sum, s) => sum + s.visitors, 0);
  const none = 'No visitors either period';

  return (
    <section aria-labelledby="visitors-heading" className="flex flex-col gap-4">
      <div>
        <h2 id="visitors-heading" className="m-0 text-base font-semibold text-slate-900">
          Visitors
        </h2>
        <p className="m-0 mt-0.5 text-sm text-slate-500">
          People browsing {perStore ? 'your shops' : 'the shop'}. A visitor counts once a day; no
          cookies are used, and your own visits are left out.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <DashboardPanel style={stagger(firstStagger)} title="Right now">
          <LiveVisitors endpoint={liveEndpoint} perStore={perStore} />
        </DashboardPanel>

        <DashboardPanel
          style={stagger(firstStagger + 1)}
          className="xl:col-span-2"
          title="Visitors over time"
          description={`${rangeLabel}, by ${stats.granularity}.`}
        >
          <div className="mb-4 flex flex-wrap gap-x-10 gap-y-3">
            <div>
              <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Users className="size-3.5" aria-hidden /> Visitors
              </p>
              <p className="m-0 mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formatNumber(totals.visitors)}
              </p>
              <Delta current={totals.visitors} previous={previous.visitors} none={none} />
            </div>
            <div>
              <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Eye className="size-3.5" aria-hidden /> Page views
              </p>
              <p className="m-0 mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {formatNumber(totals.pageViews)}
              </p>
              <Delta current={totals.pageViews} previous={previous.pageViews} none={none} />
            </div>
            <div>
              <p className="m-0 text-xs font-medium text-slate-500">Pages per visitor</p>
              <p className="m-0 mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {totals.visitors > 0 ? (totals.pageViews / totals.visitors).toFixed(1) : '0'}
              </p>
            </div>
          </div>
          <VisitorsChart
            points={stats.series}
            granularity={stats.granularity}
            label={`Visitors by ${stats.granularity}, ${rangeLabel.toLowerCase()}`}
          />
        </DashboardPanel>
      </div>

      <div
        className={
          perStore
            ? 'grid gap-6 md:grid-cols-2 xl:grid-cols-4'
            : 'grid gap-6 md:grid-cols-2 xl:grid-cols-3'
        }
      >
        <DashboardPanel
          style={stagger(firstStagger + 2)}
          title="Top pages"
          description="Most opened in this period."
        >
          <BarList
            empty="No visits in this period."
            rows={stats.topPages.map((page) => ({
              key: `${page.storeName ?? ''}${page.path}`,
              label: (
                <>
                  {pageLabel(page)}
                  {page.storeName ? (
                    <span className="ms-1.5 text-xs text-slate-400">{page.storeName}</span>
                  ) : null}
                </>
              ),
              value: page.views,
              display: formatNumber(page.views),
              hint: page.views === 1 ? 'view' : 'views',
            }))}
          />
        </DashboardPanel>

        <DashboardPanel
          style={stagger(firstStagger + 3)}
          title="Where they come from"
          description="The site or app that sent each visitor. Direct: typed or saved link."
        >
          <BarList
            empty="No visits in this period."
            rows={stats.sources.slice(0, 7).map((source) => ({
              key: source.key,
              label: sourceLabel(source.key),
              value: source.visitors,
              display: formatNumber(source.visitors),
              hint: percent(source.visitors, sourceTotal),
            }))}
          />
        </DashboardPanel>

        <DashboardPanel
          style={stagger(firstStagger + 4)}
          title="Devices"
          description="What visitors browse with."
        >
          <BarList
            empty="No visits in this period."
            rows={stats.devices.map((device) => ({
              key: device.key,
              label: deviceLabel(device.key),
              value: device.visitors,
              display: percent(device.visitors, deviceTotal),
              hint: formatNumber(device.visitors),
            }))}
          />
        </DashboardPanel>

        {perStore ? (
          <DashboardPanel
            style={stagger(firstStagger + 5)}
            title="Visitors by store"
            description="Visitors in this period."
          >
            <BarList
              empty="No visits in this period."
              rows={stats.stores.map((store) => ({
                key: store.id,
                label: store.name,
                value: store.visitors,
                display: formatNumber(store.visitors),
                hint: `${formatNumber(store.pageViews)} views`,
              }))}
            />
          </DashboardPanel>
        ) : null}
      </div>
    </section>
  );
}
