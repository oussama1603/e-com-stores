/**
 * Languages a store can be generated in.
 *
 * To add a language:
 *   1. add an entry here,
 *   2. copy shared/src/locales/en.json to shared/src/locales/<code>.json and translate it,
 *   3. register the file in shared/src/locales/index.ts.
 * The type checker reports any key missing from the new file. No database
 * migration is needed, because the store language is stored as a plain string.
 *
 * `currencies` are the currencies the store builder offers for the language
 * (the first is preselected); with only one, no choice is shown. The currency
 * only seeds a new store: the owner can change it later in settings.
 */
import { ARAB_CURRENCY_CODES, type CurrencyCode } from './currencies.js';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', currencies: ['USD'], name: 'English', nativeName: 'English', dir: 'ltr' },
  {
    code: 'ar',
    currencies: ARAB_CURRENCY_CODES,
    name: 'Arabic',
    nativeName: 'العربية',
    dir: 'rtl',
  },
  { code: 'fr', currencies: ['EUR'], name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', currencies: ['EUR'], name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'de', currencies: ['EUR'], name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  {
    code: 'pt',
    currencies: ['EUR', 'BRL'],
    name: 'Portuguese',
    nativeName: 'Português',
    dir: 'ltr',
  },
  { code: 'lt', currencies: ['EUR'], name: 'Lithuanian', nativeName: 'Lietuvių', dir: 'ltr' },
] as const satisfies readonly {
  code: string;
  currencies: readonly [CurrencyCode, ...CurrencyCode[]];
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}[];

export type LanguageInfo = (typeof SUPPORTED_LANGUAGES)[number];
export type LanguageCode = LanguageInfo['code'];
export type TextDirection = LanguageInfo['dir'];

export const LANGUAGE_CODES = SUPPORTED_LANGUAGES.map((l) => l.code) as [
  LanguageCode,
  ...LanguageCode[],
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export function isLanguageCode(value: string): value is LanguageCode {
  return (LANGUAGE_CODES as readonly string[]).includes(value);
}

export function getLanguage(code: string): LanguageInfo {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function getTextDirection(code: string): TextDirection {
  return getLanguage(code).dir;
}

export function isRtl(code: string): boolean {
  return getTextDirection(code) === 'rtl';
}

/** The currency a new store in this language starts with. */
export function getDefaultCurrency(code: string): CurrencyCode {
  return getLanguage(code).currencies[0];
}

/** Whether the store builder offers `currency` for stores in `language`. */
export function isCurrencyForLanguage(language: string, currency: string): boolean {
  return (getLanguage(language).currencies as readonly string[]).includes(currency);
}
