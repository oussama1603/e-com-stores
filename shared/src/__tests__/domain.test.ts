import { describe, expect, it } from 'vitest';
import { customDomainSchema, isValidDomain, normalizeDomain } from '../schemas/domain.js';

describe('normalizeDomain', () => {
  it('keeps only the host name of a pasted address', () => {
    expect(normalizeDomain('  https://Shop.Example.com/about?x=1 ')).toBe('shop.example.com');
    expect(normalizeDomain('shop.example.com:8080')).toBe('shop.example.com');
    expect(normalizeDomain('shop.example.com.')).toBe('shop.example.com');
  });
});

describe('isValidDomain', () => {
  it.each(['shop.example.com', 'example.dz', 'my-shop.co.uk', 'xn--mgbh0fb.xn--ngbrx'])(
    'accepts %s',
    (domain) => expect(isValidDomain(domain)).toBe(true),
  );

  it.each([
    'localhost',
    'example',
    '-shop.example.com',
    'shop_.example.com',
    'example.123',
    '10.0.0.1',
  ])('refuses %s', (domain) => expect(isValidDomain(domain)).toBe(false));
});

describe('customDomainSchema', () => {
  it('normalises the domain and allows null to disconnect it', () => {
    expect(customDomainSchema.parse({ domain: 'HTTPS://Shop.Example.com/' })).toEqual({
      domain: 'shop.example.com',
    });
    expect(customDomainSchema.parse({ domain: null })).toEqual({ domain: null });
  });
});
