import {
  DM_Sans,
  Inter,
  Lora,
  Merriweather,
  Montserrat,
  Noto_Sans_Arabic,
  Playfair_Display,
  Poppins,
} from 'next/font/google';
import type { ThemeFontKey } from '@multistore/shared';

/*
 * Every theme font is declared once. preload is off, so a browser only
 * downloads the files of the fonts a store's CSS actually uses. next/font only
 * accepts literal options, so they are repeated for each font.
 */
const inter = Inter({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  variable: '--sf-font-inter',
});
const dmSans = DM_Sans({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  variable: '--sf-font-dm-sans',
});
const poppins = Poppins({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--sf-font-poppins',
});
const montserrat = Montserrat({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  variable: '--sf-font-montserrat',
});
const playfair = Playfair_Display({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  variable: '--sf-font-playfair',
});
const lora = Lora({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  variable: '--sf-font-lora',
});
const merriweather = Merriweather({
  display: 'swap',
  preload: false,
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '700'],
  variable: '--sf-font-merriweather',
});
/** Covers Arabic text whatever Latin font the theme picked. */
const notoArabic = Noto_Sans_Arabic({
  display: 'swap',
  preload: false,
  subsets: ['arabic'],
  variable: '--sf-font-arabic',
});

export const storefrontFontVariables = [
  inter,
  dmSans,
  poppins,
  montserrat,
  playfair,
  lora,
  merriweather,
  notoArabic,
]
  .map((font) => font.variable)
  .join(' ');

const FONT_VARIABLE: Record<ThemeFontKey, string | null> = {
  inter: '--sf-font-inter',
  'dm-sans': '--sf-font-dm-sans',
  poppins: '--sf-font-poppins',
  montserrat: '--sf-font-montserrat',
  'playfair-display': '--sf-font-playfair',
  lora: '--sf-font-lora',
  merriweather: '--sf-font-merriweather',
  system: null,
};

const SYSTEM_STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** CSS font-family value for a theme font, with Arabic and system fallbacks. */
export function fontStack(key: ThemeFontKey): string {
  const variable = FONT_VARIABLE[key];
  return [variable ? `var(${variable})` : null, 'var(--sf-font-arabic)', SYSTEM_STACK]
    .filter(Boolean)
    .join(', ');
}
