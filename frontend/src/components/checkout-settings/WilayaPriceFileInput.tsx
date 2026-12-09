'use client';

import {
  ALGERIA_WILAYAS,
  parseCsv,
  parseWilayaPriceFile,
  wilayaPriceTemplateCsv,
  type WilayaPriceFileResult,
  type WilayaRate,
} from '@multistore/shared';
import { CheckCircle2, Download, FileSpreadsheet, Loader2, Upload, X } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';

const ACCEPT =
  '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MAX_BYTES = 2 * 1024 * 1024;

/** A problem with the file the owner can fix; its message is shown as is. */
class FileProblem extends Error {}

/** Reads a .csv or .xlsx file into rows of cells. */
async function readRows(file: File): Promise<unknown[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.xlsx')) {
    const { readSheet } = await import('read-excel-file/browser');
    return readSheet(file);
  }
  if (name.endsWith('.csv') || name.endsWith('.txt')) return parseCsv(await file.text());
  if (name.endsWith('.xls')) {
    throw new FileProblem(
      'Old .xls files cannot be read. In Excel, use File > Save as > .xlsx or .csv.',
    );
  }
  throw new FileProblem('Choose a .xlsx or .csv file.');
}

/** Downloads the price file template: default prices, or the given ones. */
export function downloadPriceTemplate(rates?: WilayaRate[]) {
  const blob = new Blob([wilayaPriceTemplateCsv(rates)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = rates ? 'delivery-prices.csv' : 'delivery-prices-template.csv';
  link.click();
  URL.revokeObjectURL(url);
}

/** Short summary of the prices read from a file. */
function Summary({ result }: { result: WilayaPriceFileResult }) {
  const offered = result.rates.filter((r) => r.home !== null || r.office !== null);
  const homes = offered.map((r) => r.home).filter((p): p is number => p !== null);
  const desks = offered.map((r) => r.office).filter((p): p is number => p !== null);
  const range = (list: number[]) =>
    list.length === 0
      ? 'not offered'
      : Math.min(...list) === Math.max(...list)
        ? formatMoney(list[0]!, 'DZD')
        : `${formatMoney(Math.min(...list), 'DZD')} to ${formatMoney(Math.max(...list), 'DZD')}`;
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-3">
      <div>
        <dt className="text-slate-500">Wilayas delivered</dt>
        <dd className="font-semibold text-slate-900">
          {offered.length} of {ALGERIA_WILAYAS.length}
        </dd>
      </div>
      <div>
        <dt className="text-slate-500">Home delivery</dt>
        <dd className="font-semibold text-slate-900">{range(homes)}</dd>
      </div>
      <div>
        <dt className="text-slate-500">Stop desk</dt>
        <dd className="font-semibold text-slate-900">{range(desks)}</dd>
      </div>
    </dl>
  );
}

/**
 * Delivery price file for stores in Algerian dinars: a .xlsx or .csv file with a
 * home price and a stop desk price per wilaya. `onChange` gets the prices once the
 * file reads without errors, and null when it is removed or has errors.
 */
export function WilayaPriceFileInput({
  onChange,
  error,
  disabled,
}: {
  onChange: (rates: WilayaRate[] | null) => void;
  error?: string;
  disabled?: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<WilayaPriceFileResult | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const load = async (file: File) => {
    setFileName(file.name);
    setResult(null);
    setReadError(null);
    onChange(null);
    if (file.size > MAX_BYTES) {
      setReadError('This file is larger than 2 MB. A price list is usually much smaller.');
      return;
    }
    setReading(true);
    try {
      const parsed = parseWilayaPriceFile((await readRows(file)) as never);
      setResult(parsed);
      onChange(parsed.errors.length === 0 ? parsed.rates : null);
    } catch (err) {
      setReadError(
        err instanceof FileProblem
          ? err.message
          : 'This file could not be read. Check that it is a .xlsx or .csv file.',
      );
    } finally {
      setReading(false);
    }
  };

  const clear = () => {
    setFileName(null);
    setResult(null);
    setReadError(null);
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !disabled) void load(file);
  };

  const ok = result && result.errors.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center gap-3 rounded-lg border-2 border-dashed px-5 py-6 text-center transition-colors',
          dragging
            ? 'border-violet-500 bg-violet-50'
            : error && !fileName
              ? 'border-red-300 bg-red-50/40'
              : 'border-slate-300 bg-slate-50/60',
        )}
      >
        {fileName ? (
          <div className="flex max-w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
            {reading ? (
              <Loader2 className="size-5 shrink-0 animate-spin text-violet-600" aria-hidden />
            ) : ok ? (
              <CheckCircle2 className="size-5 shrink-0 text-green-600" aria-hidden />
            ) : (
              <FileSpreadsheet className="size-5 shrink-0 text-slate-500" aria-hidden />
            )}
            <span className="truncate text-sm font-medium text-slate-900">{fileName}</span>
            <button
              type="button"
              onClick={clear}
              disabled={disabled}
              aria-label="Remove file"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <>
            <span className="flex size-10 items-center justify-center rounded-full bg-violet-100 text-violet-700">
              <FileSpreadsheet className="size-5" aria-hidden />
            </span>
            <div className="text-sm">
              <p className="font-medium text-slate-900">Drop your delivery price file here</p>
              <p className="text-slate-500">
                Excel (.xlsx) or CSV: one row per wilaya with a home price and a stop desk price.
              </p>
            </div>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            size="sm"
            variant={fileName ? 'outline' : 'primary'}
            icon={<Upload className="size-4" />}
            disabled={disabled || reading}
            onClick={() => inputRef.current?.click()}
          >
            {fileName ? 'Choose another file' : 'Choose file'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Download className="size-4" />}
            disabled={disabled}
            onClick={() => downloadPriceTemplate()}
          >
            Download template
          </Button>
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          aria-label="Delivery price file"
          disabled={disabled}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void load(file);
          }}
        />
      </div>

      {error && !fileName ? <p className="text-sm text-red-600">{error}</p> : null}
      {readError ? <Alert tone="error">{readError}</Alert> : null}

      {result && result.errors.length > 0 ? (
        <Alert tone="error" title="Fix these rows in the file, then choose it again">
          <ul className="list-disc ps-4">
            {result.errors.slice(0, 8).map((e) => (
              <li key={e}>{e}</li>
            ))}
            {result.errors.length > 8 ? <li>and {result.errors.length - 8} more</li> : null}
          </ul>
        </Alert>
      ) : null}

      {ok ? (
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4">
          <Summary result={result} />
          {result.warnings.map((w) => (
            <Alert key={w} tone="warning">
              {w}
            </Alert>
          ))}
        </div>
      ) : null}
    </div>
  );
}
