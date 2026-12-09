import {
  ALGERIA_WILAYAS,
  DEFAULT_WILAYA_PRICES,
  type WilayaRate,
  type WilayaRateOverrides,
} from './algeria.js';

/**
 * Reading a delivery price file (CSV or Excel, already split into rows) into a
 * home price and a desk price per wilaya. Files from delivery companies differ,
 * so columns are found from their titles in French, English or Arabic, and
 * wilayas are matched by number or by name.
 */

/** One cell as read from a CSV or Excel file. */
export type PriceFileCell = string | number | boolean | Date | null | undefined;

export interface WilayaPriceFileResult {
  /** All 58 wilayas; wilayas missing from the file have no delivery (null prices). */
  rates: WilayaRate[];
  /** Wilaya codes found in the file. */
  found: number[];
  /** Wilaya codes not in the file. */
  missing: number[];
  /** Problems that stop the file from being used. */
  errors: string[];
  /** Things worth knowing that do not stop the import. */
  warnings: string[];
}

const PRICE_MAX = 100_000;
const MAX_LISTED = 5;

/** Lowercase, without accents, Arabic letter variants or punctuation, for comparing words. */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ٰٟـ]/g, '') // Arabic diacritics and tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]+/g, ' ')
    .trim();
}

const compact = (value: string) => normalize(value).replace(/ /g, '');

const HOME_WORDS = ['domicile', 'home', 'house', 'door', 'منزل', 'المنزل', 'للمنزل', 'البيت'];
const DESK_WORDS = [
  'stop desk',
  'stopdesk',
  'desk',
  'bureau',
  'office',
  'agence',
  'relais',
  'pickup',
  'مكتب',
  'المكتب',
  'الوكاله',
];

const hasWord = (cell: string, words: string[]) => {
  const text = ` ${normalize(cell)} `;
  return words.some((word) => text.includes(` ${word} `) || compact(cell).includes(compact(word)));
};

/** Other spellings seen in delivery company files. */
const ALIASES: Record<number, string[]> = {
  6: ['bejaia', 'bougie'],
  11: ['tamanghasset'],
  16: ['algiers', 'al djazair', 'alger centre'],
  34: ['bba'],
  44: ['ain defla'],
  46: ['ain temouchent'],
  47: ['ghardaia'],
};

const NAME_KEYS: { code: number; key: string }[] = ALGERIA_WILAYAS.flatMap((w) =>
  [w.name, w.nameAr, ...(ALIASES[w.code] ?? [])].map((name) => ({
    code: w.code,
    key: compact(name),
  })),
).sort((a, b) => b.key.length - a.key.length); // longest first: "Bordj Badji Mokhtar" before "Bordj"

/** The wilaya a cell names, by number ("16", "16 - Alger") or by name; undefined if none. */
function wilayaFromCell(cell: PriceFileCell): number | undefined {
  if (typeof cell === 'number') {
    return Number.isInteger(cell) && cell >= 1 && cell <= ALGERIA_WILAYAS.length ? cell : undefined;
  }
  if (typeof cell !== 'string' || !cell.trim()) return undefined;
  const numbered = /^\s*(\d{1,2})(?:\s*[-–.:)/]\s*|\s+|$)/.exec(cell);
  if (numbered) {
    const code = Number(numbered[1]);
    if (code >= 1 && code <= ALGERIA_WILAYAS.length) return code;
  }
  const key = compact(cell.replace(/^\s*(wilaya|ولاية)\s+(de\s+|d')?/i, ''));
  if (!key) return undefined;
  const exact = NAME_KEYS.find((n) => n.key === key);
  if (exact) return exact.code;
  return NAME_KEYS.find((n) => n.key.length >= 4 && key.includes(n.key))?.code;
}

const NOT_OFFERED = new Set(['', '-', 'x', 'non', 'no', 'na', 'n a', 'none', 'لا', 'غير متوفر']);

/** A price, null when that delivery type is not offered, or "invalid". */
function priceFromCell(cell: PriceFileCell): number | null | 'invalid' {
  if (cell === null || cell === undefined) return null;
  if (typeof cell === 'number') {
    return Number.isFinite(cell) && cell >= 0 && cell <= PRICE_MAX
      ? Math.round(cell * 100) / 100
      : 'invalid';
  }
  if (typeof cell !== 'string') return 'invalid';
  if (NOT_OFFERED.has(normalize(cell)) || /^[\s\-–—/]*$/.test(cell)) return null;
  let text = cell
    .replace(/[\s  ]/g, '')
    .replace(/(dzd|da|دج|د\.ج|dinars?)\.?$/i, '')
    .replace(/^(dzd|da)/i, '');
  // "1.400" and "1,400" are thousands; "450,50" is a decimal comma.
  if (/^\d{1,3}([.,]\d{3})+$/.test(text)) text = text.replace(/[.,]/g, '');
  else text = text.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(text)) return 'invalid';
  const value = Number(text);
  return value <= PRICE_MAX ? Math.round(value * 100) / 100 : 'invalid';
}

const cellText = (cell: PriceFileCell) =>
  cell === null || cell === undefined ? '' : cell instanceof Date ? '' : String(cell);

const listCodes = (codes: number[]) =>
  codes.length > MAX_LISTED
    ? `${codes.slice(0, MAX_LISTED).join(', ')} and ${codes.length - MAX_LISTED} more`
    : codes.join(', ');

/** Finds the title row: the first one with both a home column and a desk column. */
function findColumns(rows: PriceFileCell[][]) {
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const row = rows[r] ?? [];
    let home = -1;
    let desk = -1;
    row.forEach((cell, c) => {
      const text = cellText(cell);
      if (!text || wilayaFromCell(cell) !== undefined) return;
      const isDesk = hasWord(text, DESK_WORDS);
      const isHome = hasWord(text, HOME_WORDS);
      if (isDesk && !isHome && desk < 0) desk = c;
      else if (isHome && !isDesk && home < 0) home = c;
    });
    if (home >= 0 && desk >= 0) return { headerRow: r, home, desk };
  }
  return null;
}

/** Reads the rows of a delivery price file. Nothing is saved: the caller shows the result. */
export function parseWilayaPriceFile(rows: PriceFileCell[][]): WilayaPriceFileResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const prices = new Map<number, { home: number | null; office: number | null; row: number }>();
  const conflicts = new Set<number>();
  const unknownRows: number[] = [];

  const columns = findColumns(rows);
  if (!columns) {
    warnings.push(
      'No "home" and "desk" column titles were found, so the first price on each row is read as home delivery and the second as desk delivery.',
    );
  }
  const start = columns ? columns.headerRow + 1 : 0;

  for (let r = start; r < rows.length; r++) {
    const row = rows[r] ?? [];
    const rowNumber = r + 1;
    if (row.every((cell) => cellText(cell).trim() === '')) continue;
    if (typeof row[0] === 'string' && /^sep=/i.test(row[0])) continue;

    // The wilaya is the first cell, left of the prices, that names one.
    const priceStart = columns ? Math.min(columns.home, columns.desk) : row.length;
    let code: number | undefined;
    let codeCell = -1;
    for (let c = 0; c < Math.min(row.length, priceStart); c++) {
      code = wilayaFromCell(row[c]);
      if (code !== undefined) {
        codeCell = c;
        break;
      }
    }
    if (code === undefined) {
      if (row.some((cell) => cellText(cell).trim())) unknownRows.push(rowNumber);
      continue;
    }

    let homeCell: PriceFileCell;
    let deskCell: PriceFileCell;
    if (columns) {
      homeCell = row[columns.home];
      deskCell = row[columns.desk];
    } else {
      // Without titles: the prices are the cells after the wilaya that are not its name.
      const rest = row
        .slice(codeCell + 1)
        .filter((cell) => wilayaFromCell(cell) !== code && priceFromCell(cell) !== 'invalid');
      homeCell = rest[0];
      deskCell = rest[1];
    }
    const wilaya = ALGERIA_WILAYAS[code - 1]!;
    const home = priceFromCell(homeCell);
    const office = priceFromCell(deskCell);
    if (home === 'invalid') {
      errors.push(
        `Row ${rowNumber} (${wilaya.name}): home price "${cellText(homeCell)}" is not a valid price.`,
      );
    }
    if (office === 'invalid') {
      errors.push(
        `Row ${rowNumber} (${wilaya.name}): desk price "${cellText(deskCell)}" is not a valid price.`,
      );
    }
    if (home === 'invalid' || office === 'invalid') continue;

    const earlier = prices.get(code);
    if (earlier && (earlier.home !== home || earlier.office !== office)) {
      conflicts.add(code);
      errors.push(
        `${wilaya.name} appears on rows ${earlier.row} and ${rowNumber} with different prices. Keep one row.`,
      );
      continue;
    }
    if (!earlier) prices.set(code, { home, office, row: rowNumber });
  }

  const found = [...prices.keys()].sort((a, b) => a - b);
  const missing = ALGERIA_WILAYAS.map((w) => w.code).filter((c) => !prices.has(c));

  if (found.length === 0 && errors.length === 0) {
    errors.push(
      'No wilaya was found in this file. Each row needs a wilaya (number or name), a home price and a desk price.',
    );
  } else if (missing.length > 0 && found.length > 0) {
    warnings.push(
      `${missing.length} ${missing.length === 1 ? 'wilaya is' : 'wilayas are'} not in the file (${listCodes(missing)}). Customers there will not be able to order.`,
    );
  }
  if (unknownRows.length > 0 && found.length > 0) {
    warnings.push(
      `${unknownRows.length} ${unknownRows.length === 1 ? 'row was' : 'rows were'} skipped because no wilaya was recognised (row ${listCodes(unknownRows)}).`,
    );
  }
  const noDelivery = found.filter((c) => {
    const p = prices.get(c)!;
    return p.home === null && p.office === null;
  });
  if (noDelivery.length > 0) {
    warnings.push(
      `${noDelivery.length} ${noDelivery.length === 1 ? 'wilaya has' : 'wilayas have'} no price at all, so no delivery there (${listCodes(noDelivery)}).`,
    );
  }

  return {
    rates: ALGERIA_WILAYAS.map((w) => {
      const p = prices.get(w.code);
      return { code: w.code, home: p?.home ?? null, office: p?.office ?? null };
    }),
    found,
    missing,
    errors,
    warnings,
  };
}

/**
 * A template to fill in, with the default prices. Semicolons and a byte order
 * mark make Excel set to French open it in columns with the Arabic names intact.
 */
export function wilayaPriceTemplateCsv(rates?: WilayaRate[]): string {
  const lines = ['Code;Wilaya;الولاية;Domicile (DA);Stop desk (DA)'];
  for (const w of ALGERIA_WILAYAS) {
    const own = rates?.find((r) => r.code === w.code);
    const fallback = DEFAULT_WILAYA_PRICES[w.zone];
    const home = own ? own.home : fallback.home;
    const office = own ? own.office : fallback.office;
    lines.push([w.code, w.name, w.nameAr, home ?? '', office ?? ''].join(';'));
  }
  return `﻿${lines.join('\r\n')}\r\n`;
}

/** Splits CSV text into rows. Handles quotes and guesses the separator (; , or tab). */
export function parseCsv(text: string): string[][] {
  const body = text.replace(/^﻿/, '');
  const firstLine = body.split(/\r?\n/, 1)[0] ?? '';
  const sepMatch = /^sep=(.)/i.exec(firstLine);
  const separator =
    sepMatch?.[1] ??
    [';', '\t', ','].reduce((best, s) =>
      firstLine.split(s).length > firstLine.split(best).length ? s : best,
    );
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!;
    if (quoted) {
      if (ch === '"' && body[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === separator) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && body[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Store settings keep only prices that differ from the zone defaults. */
export function toWilayaOverrides(rates: WilayaRate[]): WilayaRateOverrides {
  const overrides: WilayaRateOverrides = {};
  for (const rate of rates) {
    const wilaya = ALGERIA_WILAYAS.find((w) => w.code === rate.code);
    if (!wilaya) continue;
    const fallback = DEFAULT_WILAYA_PRICES[wilaya.zone];
    if (rate.home !== fallback.home || rate.office !== fallback.office) {
      overrides[String(rate.code)] = { home: rate.home, office: rate.office };
    }
  }
  return overrides;
}
