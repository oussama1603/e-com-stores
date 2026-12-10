'use client';

import {
  ALGERIA_WILAYAS,
  DEFAULT_WILAYA_PRICES,
  getWilayaRates,
  type WilayaRate,
  type WilayaRateOverrides,
} from '@multistore/shared';
import { Download, RotateCcw, Search, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { SettingsCard } from './SettingsCard';
import { downloadPriceTemplate, WilayaPriceFileInput } from './WilayaPriceFileInput';

const ZONE_LABELS: Record<string, string> = {
  algiers: 'Algiers',
  north: 'North',
  highlands: 'Highlands',
  south: 'South',
  farSouth: 'Far south',
};

/** One editable price: the text typed and whether that delivery type is offered. */
interface PriceCell {
  on: boolean;
  text: string;
}
interface Row {
  code: number;
  home: PriceCell;
  office: PriceCell;
}

const cell = (price: number | null, fallback: number): PriceCell => ({
  on: price !== null,
  text: String(price ?? fallback),
});

function toRows(rates: WilayaRate[]): Row[] {
  return rates.map((rate) => {
    const zone = ALGERIA_WILAYAS.find((w) => w.code === rate.code)!.zone;
    const fallback = DEFAULT_WILAYA_PRICES[zone];
    return {
      code: rate.code,
      home: cell(rate.home, fallback.home),
      office: cell(rate.office, fallback.office),
    };
  });
}

function parsePrice(c: PriceCell): number | null | 'invalid' {
  if (!c.on) return null;
  const value = Number(c.text);
  return c.text.trim() !== '' && Number.isFinite(value) && value >= 0 && value <= 100_000
    ? Math.round(value * 100) / 100
    : 'invalid';
}

/** Home and office delivery prices for the 58 wilayas (stores that sell in DZD). */
export function WilayaPricesCard({
  storeId,
  overrides,
}: {
  storeId: string;
  overrides: WilayaRateOverrides;
}) {
  const router = useRouter();
  const toast = useToast();
  const initial = useMemo(() => toRows(getWilayaRates(overrides)), [overrides]);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<WilayaRate[] | null>(null);
  const [rows, setRows] = useState<Row[]>(initial);
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(rows) !== JSON.stringify(initial);

  const update = (code: number, type: 'home' | 'office', change: Partial<PriceCell>) =>
    setRows((current) =>
      current.map((r) => (r.code === code ? { ...r, [type]: { ...r[type], ...change } } : r)),
    );

  const invalid = rows.some(
    (r) => parsePrice(r.home) === 'invalid' || parsePrice(r.office) === 'invalid',
  );

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.put(`/api/stores/${storeId}/wilaya-delivery`, {
        rates: rows.map((r) => ({
          code: r.code,
          home: parsePrice(r.home),
          office: parsePrice(r.office),
        })),
      });
      toast.success('Delivery prices saved');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const query = filter.trim().toLowerCase();
  const visible = rows.filter((r) => {
    if (!query) return true;
    const w = ALGERIA_WILAYAS.find((x) => x.code === r.code)!;
    return `${w.code} ${w.name} ${w.nameAr}`.toLowerCase().includes(query);
  });

  const priceInput = (row: Row, type: 'home' | 'office', label: string) => {
    const c = row[type];
    const bad = parsePrice(c) === 'invalid';
    return (
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={c.on}
          onChange={(e) => update(row.code, type, { on: e.target.checked })}
          aria-label={`Offer ${label} delivery`}
          className="size-4 accent-violet-600"
        />
        <input
          type="number"
          min="0"
          step="10"
          inputMode="decimal"
          value={c.text}
          disabled={!c.on}
          aria-label={`${label} price`}
          aria-invalid={bad || undefined}
          onChange={(e) => update(row.code, type, { text: e.target.value })}
          className={cn(
            'h-9 w-24 rounded-lg border bg-white px-2 text-sm text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400',
            bad ? 'border-red-400' : 'border-slate-200',
          )}
        />
      </div>
    );
  };

  return (
    <SettingsCard
      title="Delivery prices by wilaya"
      description="Prices in DZD for home delivery and stop desk pickup. Upload a new price file or edit a price below; untick a box to stop offering that delivery type in a wilaya."
      footer={
        <>
          <Button variant="outline" disabled={!dirty || saving} onClick={() => setRows(initial)}>
            Discard changes
          </Button>
          <Button loading={saving} disabled={!dirty || invalid} onClick={() => void save()}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        {invalid ? <Alert tone="warning">Some prices are empty or not valid numbers.</Alert> : null}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={importing ? 'secondary' : 'outline'}
            icon={<Upload className="size-4" />}
            disabled={saving}
            onClick={() => {
              setImporting((v) => !v);
              setImported(null);
            }}
          >
            Upload price file
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Download className="size-4" />}
            onClick={() => downloadPriceTemplate(getWilayaRates(overrides))}
          >
            Download current prices
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw className="size-4" />}
            disabled={saving}
            onClick={() => {
              setRows(toRows(getWilayaRates()));
              toast.success(
                'Standard prices filled in',
                'North: 500 DA stop desk, 900 DA home. South: 900 DA stop desk, 1,300 DA home. Check them, then save.',
              );
            }}
          >
            Use standard prices
          </Button>
        </div>
        {importing ? (
          <div className="enter-up flex flex-col gap-3 rounded-lg border border-violet-200 bg-violet-50/30 p-4">
            <WilayaPriceFileInput disabled={saving} onChange={setImported} />
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setImporting(false);
                  setImported(null);
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!imported}
                onClick={() => {
                  if (!imported) return;
                  setRows(toRows(imported));
                  setImporting(false);
                  setImported(null);
                  toast.success('Prices filled in from the file', 'Check them, then save.');
                }}
              >
                Use these prices
              </Button>
            </div>
          </div>
        ) : null}
        <div className="relative max-w-xs">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Find a wilaya"
            aria-label="Find a wilaya"
            className="h-9 w-full rounded-lg border border-slate-200 ps-9 pe-3 text-sm focus:border-violet-500 focus:ring-2 focus:ring-violet-100 focus:outline-none"
          />
        </div>
        <div className="max-h-[520px] overflow-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-start text-xs font-medium text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2.5 text-start">Wilaya</th>
                <th className="px-4 py-2.5 text-start">Zone</th>
                <th className="px-4 py-2.5 text-start">Home</th>
                <th className="px-4 py-2.5 text-start">Stop desk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => {
                const w = ALGERIA_WILAYAS.find((x) => x.code === row.code)!;
                return (
                  <tr key={row.code}>
                    <td className="px-4 py-2">
                      <span className="font-medium text-slate-900">
                        {String(w.code).padStart(2, '0')} {w.name}
                      </span>{' '}
                      <span className="text-slate-400" dir="rtl">
                        {w.nameAr}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-slate-500">{ZONE_LABELS[w.zone]}</td>
                    <td className="px-4 py-2">{priceInput(row, 'home', `${w.name} home`)}</td>
                    <td className="px-4 py-2">
                      {priceInput(row, 'office', `${w.name} stop desk`)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </SettingsCard>
  );
}
