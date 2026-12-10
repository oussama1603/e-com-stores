import { describe, expect, it } from 'vitest';
import { ALGERIA_WILAYAS } from '../constants/algeria.js';
import { parseCsv, parseWilayaPriceFile } from '../constants/wilaya-price-file.js';

describe('parseWilayaPriceFile', () => {
  it('reads titled columns in French and matches wilayas by number', () => {
    const result = parseWilayaPriceFile([
      ['Code', 'Wilaya', 'Domicile', 'Stop desk'],
      [16, 'Alger', 400, 300],
      [31, 'Oran', '600', '450'],
    ]);
    expect(result.errors).toEqual([]);
    expect(result.found).toEqual([16, 31]);
    expect(result.rates.find((r) => r.code === 16)).toEqual({ code: 16, home: 400, office: 300 });
    expect(result.rates.find((r) => r.code === 31)).toEqual({ code: 31, home: 600, office: 450 });
  });

  it('matches wilayas by Arabic name and Arabic column titles', () => {
    const result = parseWilayaPriceFile([
      ['الولاية', 'المنزل', 'المكتب'],
      ['وهران', 700, 500],
    ]);
    expect(result.errors).toEqual([]);
    expect(result.found).toEqual([31]);
  });

  it('gives wilayas missing from the file no delivery and warns about them', () => {
    const result = parseWilayaPriceFile([
      ['Wilaya', 'Home', 'Desk'],
      ['Alger', 400, 300],
    ]);
    expect(result.missing).toHaveLength(ALGERIA_WILAYAS.length - 1);
    expect(result.rates.find((r) => r.code === 1)).toEqual({ code: 1, home: null, office: null });
    expect(result.warnings.some((w) => w.includes('not in the file'))).toBe(true);
  });

  it('reports a price that is not a number', () => {
    const result = parseWilayaPriceFile([
      ['Wilaya', 'Home', 'Desk'],
      ['Alger', 'cheap', 300],
    ]);
    expect(result.errors[0]).toMatch(/home price "cheap"/);
  });

  it('refuses a wilaya listed twice with different prices', () => {
    const result = parseWilayaPriceFile([
      ['Wilaya', 'Home', 'Desk'],
      ['Alger', 400, 300],
      ['16', 500, 300],
    ]);
    expect(result.errors.some((e) => e.includes('different prices'))).toBe(true);
  });

  it('refuses a file without any wilaya', () => {
    const result = parseWilayaPriceFile([
      ['Name', 'Price'],
      ['Shoes', 'free'],
    ]);
    expect(result.errors[0]).toMatch(/No wilaya was found/);
  });

  it('reads a semicolon CSV', () => {
    const rows = parseCsv('﻿Code;Wilaya;Domicile (DA);Stop desk (DA)\r\n16;Alger;400;300\r\n');
    expect(parseWilayaPriceFile(rows).found).toEqual([16]);
  });
});
