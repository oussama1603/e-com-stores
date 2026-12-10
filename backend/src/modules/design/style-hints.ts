import type { Page } from 'playwright';

/** Raw values read from the page; every one is checked again before use. */
interface RawStyles {
  pageBackground: string;
  text: string;
  bodyFont: string;
  heading: { font: string; weight: string; size: string } | null;
  bar: { background: string; height: number } | null;
  buttons: { background: string; color: string; radius: string; height: number }[];
}

/* Runs inside the page, as plain JavaScript (the backend has no DOM types). */
const READ_STYLES = String.raw`(function readStyles() {
  const transparent = (c) => c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c);
  const backgroundOf = (start) => {
    for (let el = start; el; el = el.parentElement) {
      const c = getComputedStyle(el).backgroundColor;
      if (!transparent(c)) return c;
    }
    return 'rgb(255, 255, 255)';
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0;
  };
  const body = getComputedStyle(document.body);

  const h = [...document.querySelectorAll('h1, h2, h3')]
    .filter(visible)
    .sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0];
  const hs = h ? getComputedStyle(h) : null;

  const barEl = [...document.querySelectorAll('header, nav, [role="banner"]')].find((el) => {
    const r = el.getBoundingClientRect();
    return visible(el) && r.top < 80 && r.width > innerWidth * 0.6 && r.height < 200;
  });

  const buttons = [];
  for (const el of document.querySelectorAll('a, button, [role="button"]')) {
    if (buttons.length >= 8) break;
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 24 || r.height > 80 || r.width > 420) continue;
    const s = getComputedStyle(el);
    if (transparent(s.backgroundColor) && s.borderStyle === 'none') continue;
    buttons.push({
      background: s.backgroundColor,
      color: s.color,
      radius: s.borderTopLeftRadius,
      height: Math.round(r.height),
    });
  }

  return {
    pageBackground: backgroundOf(document.body),
    text: body.color,
    bodyFont: body.fontFamily,
    heading: hs ? { font: hs.fontFamily, weight: hs.fontWeight, size: hs.fontSize } : null,
    bar: barEl
      ? {
          background: backgroundOf(barEl),
          height: Math.round(barEl.getBoundingClientRect().height),
        }
      : null,
    buttons,
  };
})()`;

/** rgb()/rgba() to #RRGGBB; anything else (or a see-through color) gives null. */
export function toHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const m = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(
    value.trim(),
  );
  if (!m) return null;
  if (m[4] !== undefined && parseFloat(m[4]) < 0.5) return null;
  return `#${[m[1], m[2], m[3]]
    .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** Font names only: letters, digits, spaces, quotes, commas and dashes, kept short. */
function cleanFont(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const clean = value
    .replace(/[^\w\s,"'-]/g, '')
    .trim()
    .slice(0, 120);
  return clean || null;
}

function px(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const n = parseFloat(value);
  return Number.isFinite(n) && n >= 0 && n < 10_000 ? Math.round(n) : null;
}

/**
 * Turns what was read from the page into short, checked lines for the AI.
 * Page scripts could change what the DOM reports, so only colors, numbers and
 * font names pass, never free text.
 */
export function describeStyles(raw: RawStyles): string | null {
  const lines: string[] = [];
  const bg = toHex(raw.pageBackground);
  if (bg) lines.push(`Page background: ${bg}`);
  const text = toHex(raw.text);
  if (text) lines.push(`Body text color: ${text}`);
  const bodyFont = cleanFont(raw.bodyFont);
  if (bodyFont) lines.push(`Body font: ${bodyFont}`);
  if (raw.heading) {
    const font = cleanFont(raw.heading.font);
    const weight = px(raw.heading.weight);
    const size = px(raw.heading.size);
    lines.push(
      `Main title: font ${font ?? 'unknown'}, weight ${String(weight ?? 'unknown')}, size ${String(size ?? 'unknown')}px`,
    );
  }
  if (raw.bar) {
    const color = toHex(raw.bar.background);
    const height = px(String(raw.bar.height));
    if (color && height)
      lines.push(`Top navigation bar: background ${color}, ${String(height)}px tall`);
  }
  const buttons = (Array.isArray(raw.buttons) ? raw.buttons : [])
    .map((b) => ({
      background: toHex(b.background),
      color: toHex(b.color),
      radius: px(b.radius),
      height: px(String(b.height)),
    }))
    .filter((b) => b.background && b.radius !== null && b.height);
  for (const b of buttons.slice(0, 4)) {
    const shape = b.radius! * 2 >= b.height! ? 'pill' : `${String(b.radius)}px corners`;
    lines.push(`Button: background ${b.background!}, text ${b.color ?? 'unknown'}, ${shape}`);
  }
  return lines.length > 0 ? lines.join('\n') : null;
}

/** Reads the page's real colors, fonts and shapes; null when that fails. */
export async function readStyleHints(page: Page): Promise<string | null> {
  try {
    const raw = await Promise.race([
      page.evaluate<RawStyles>(READ_STYLES),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 3_000)),
    ]);
    return describeStyles(raw);
  } catch {
    return null;
  }
}

export type { RawStyles };
