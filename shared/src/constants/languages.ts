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
 * `defaultCurrency` only seeds new stores; the owner can change it in settings.
 */
export const SUPPORTED_LANGUAGES = [
  { code: 'en', defaultCurrency: 'USD', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', defaultCurrency: 'SAR', name: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'fr', defaultCurrency: 'EUR', name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', defaultCurrency: 'EUR', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'he', defaultCurrency: 'ILS', name: 'Hebrew', nativeName: 'עברית', dir: 'rtl' },
  { code: 'de', defaultCurrency: 'EUR', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
] as const;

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
