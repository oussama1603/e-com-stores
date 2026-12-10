import { describe, expect, it } from 'vitest';
import { isBot, visitDevice, visitPath, visitSource } from '../utils/visits.js';

describe('visitSource', () => {
  it('reads utm_source and ad click ids before the referrer', () => {
    expect(visitSource({ search: '?utm_source=FB', referrer: 'https://google.com/' })).toBe(
      'facebook',
    );
    expect(visitSource({ search: '?utm_source=newsletter' })).toBe('newsletter');
    expect(visitSource({ search: '?fbclid=abc' })).toBe('facebook');
    expect(visitSource({ search: '?ttclid=abc' })).toBe('tiktok');
  });

  it('names known sites and keeps other hosts', () => {
    expect(visitSource({ referrer: 'https://www.google.dz/search?q=x' })).toBe('google');
    expect(visitSource({ referrer: 'https://l.facebook.com/l.php?u=x' })).toBe('facebook');
    expect(visitSource({ referrer: 'https://www.instagram.com/' })).toBe('instagram');
    expect(visitSource({ referrer: 'https://t.co/abc' })).toBe('x');
    expect(visitSource({ referrer: 'https://blog.example.org/post' })).toBe('blog.example.org');
  });

  it('is direct without a referrer or from the shop itself', () => {
    expect(visitSource({})).toBe('direct');
    expect(visitSource({ referrer: 'not a url' })).toBe('direct');
    expect(
      visitSource({ referrer: 'https://www.myshop.com/products', ownHost: 'myshop.com' }),
    ).toBe('direct');
  });
});

describe('visitDevice and isBot', () => {
  it('tells phones, tablets and computers apart', () => {
    expect(visitDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile/15E148')).toBe('mobile');
    expect(visitDevice('Mozilla/5.0 (Linux; Android 14; SM-S911B) Mobile Safari')).toBe('mobile');
    expect(visitDevice('Mozilla/5.0 (Linux; Android 13; SM-X200) Safari/537.36')).toBe('tablet');
    expect(visitDevice('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe('tablet');
    expect(visitDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0')).toBe('desktop');
  });

  it('spots crawlers and scripts', () => {
    expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isBot('facebookexternalhit/1.1')).toBe(true);
    expect(isBot('curl/8.4.0')).toBe(true);
    expect(isBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0')).toBe(false);
  });
});

describe('visitPath', () => {
  it('drops queries, trailing slashes and order tokens', () => {
    expect(visitPath('/products/shirt/?color=red')).toBe('/products/shirt');
    expect(visitPath('/')).toBe('/');
    expect(visitPath('/orders/9275d103-547b-4cec')).toBe('/orders');
  });
});
