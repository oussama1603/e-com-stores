import { getLanguage, THEME_FONTS } from '@multistore/shared';
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  ExternalLink,
  FileText,
  Globe2,
  Package,
  Palette,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { formatDate, formatMoney, formatNumber } from '@/lib/format';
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
  const store = await getStore(storeId);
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          style={stagger(0)}
          label="Products"
          value={formatNumber(store.productCount)}
          icon={<Package />}
        />
        <StatCard
          style={stagger(1)}
          label="Orders"
          value={formatNumber(store.orderCount)}
          icon={<ShoppingBag />}
        />
        <StatCard
          style={stagger(2)}
          label="Language"
          value={language.name}
          hint={language.dir === 'rtl' ? 'Right-to-left storefront' : 'Left-to-right storefront'}
          icon={<Globe2 />}
        />
        <StatCard
          style={stagger(3)}
          label="Created"
          value={formatDate(store.createdAt)}
          hint={`Currency: ${store.currency}`}
          icon={<CalendarDays />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel index={4} title="Storefront" icon={<Globe2 />}>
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

        <Panel index={5} title="Theme" icon={<Palette />}>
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

        <Panel index={6} title="Shipping" icon={<Truck />}>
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

        <Panel index={7} title="Payments and pages" icon={<CreditCard />}>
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

      {/* Replaced by revenue, sales charts and recent orders in the dashboards stage. */}
      <EmptyState
        icon={<BarChart3 />}
        title="Sales analytics are coming soon"
        description="Revenue, sales over time, top products and recent orders for this store will appear here."
      />
    </div>
  );
}
