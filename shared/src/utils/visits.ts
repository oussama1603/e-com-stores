/**
 * Rules of the visitor analytics, shared by the API and its tests.
 */

/** Where visits come from, recognized by name; other sites are kept as their host. */
export const KNOWN_SOURCES = [
  'google',
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'whatsapp',
  'snapchat',
  'bing',
] as const;
export type KnownSource = (typeof KNOWN_SOURCES)[number];

const HOST_SOURCES: [RegExp, KnownSource][] = [
  [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'facebook'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$/, 'x'],
  [/(^|\.)whatsapp\.(com|net)$|^wa\.me$/, 'whatsapp'],
  [/(^|\.)snapchat\.com$/, 'snapchat'],
  [/(^|\.)bing\.com$/, 'bing'],
];

const CLICK_IDS: [string, KnownSource][] = [
  ['fbclid', 'facebook'],
  ['gclid', 'google'],
  ['ttclid', 'tiktok'],
  ['sccid', 'snapchat'],
  ['msclkid', 'bing'],
];

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\.|^m\.|^l\.|^lm\./, '') || null;
  } catch {
    return null;
  }
}

/**
 * The source of a visit: utm_source first, then an ad click id, then the
 * referring site. `ownHost` is the shop's own address, which never counts as a
 * source. Returns "direct" when nothing says where the visitor came from.
 */
export function visitSource(input: {
  referrer?: string | null;
  search?: string | null;
  ownHost?: string | null;
}): string {
  const params = new URLSearchParams(input.search ?? '');
  const utm = params.get('utm_source')?.trim().toLowerCase();
  if (utm) {
    const known = KNOWN_SOURCES.find(
      (s) =>
        utm === s ||
        (s === 'facebook' && (utm === 'fb' || utm === 'meta')) ||
        (s === 'instagram' && utm === 'ig'),
    );
    return (known ?? utm.replace(/[^a-z0-9._-]/g, '').slice(0, 60)) || 'direct';
  }
  for (const [param, source] of CLICK_IDS) if (params.has(param)) return source;

  const host = input.referrer ? hostOf(input.referrer) : null;
  const own = input.ownHost
    ?.toLowerCase()
    .replace(/^www\./, '')
    .replace(/:\d+$/, '');
  if (!host || host === own) return 'direct';
  return HOST_SOURCES.find(([re]) => re.test(host))?.[1] ?? host.slice(0, 100);
}

export type VisitDevice = 'mobile' | 'tablet' | 'desktop';

export function visitDevice(userAgent: string): VisitDevice {
  if (/ipad|tablet|playbook|silk|kindle|android(?!.*mobile)/i.test(userAgent)) return 'tablet';
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

/** Crawlers, link previews and scripts: their visits are not counted. */
export function isBot(userAgent: string): boolean {
  return (
    userAgent.length < 10 ||
    /bot|crawl|spider|slurp|scrap|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|skype|curl|wget|python|axios|node-fetch|undici|go-http|java\/|okhttp|postman|insomnia|monitor|uptime|pingdom/i.test(
      userAgent,
    )
  );
}

/**
 * The path as stored: no query or hash, no trailing slash, and order
 * confirmation links without their private token.
 */
export function visitPath(path: string): string {
  let clean = path.split(/[?#]/)[0] ?? '/';
  clean = clean.replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
  if (/^\/orders\//.test(clean)) return '/orders';
  return clean.slice(0, 200) || '/';
}
