/**
 * Storefront translations, one JSON file per language.
 *
 * en.json is the reference: every other file is type-checked against it, so a
 * missing key fails `npm run typecheck`. Plural strings are objects keyed by
 * Intl.PluralRules categories ("one", "other", and for Arabic also "zero",
 * "two", "few" and "many"); "other" is always required.
 */
import type { LanguageCode } from '../constants/languages.js';
import ar from './ar.json' with { type: 'json' };
import de from './de.json' with { type: 'json' };
import en from './en.json' with { type: 'json' };
import es from './es.json' with { type: 'json' };
import fr from './fr.json' with { type: 'json' };
import he from './he.json' with { type: 'json' };

export type Messages = typeof en;
export type PluralMessage = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const MESSAGES: Record<LanguageCode, Messages> = { en, ar, fr, es, he, de };

export function getMessages(language: string): Messages {
  return MESSAGES[language as LanguageCode] ?? en;
}

export type MessageValues = Record<string, string | number>;

/** Replaces {name} placeholders. Unknown placeholders are left as they are. */
export function interpolate(template: string, values: MessageValues = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** Picks the plural form for `count` in `language` and fills in {count}. */
export function pluralize(
  language: string,
  message: PluralMessage,
  count: number,
  values: MessageValues = {},
): string {
  const rule = new Intl.PluralRules(language).select(count);
  const template = message[rule] ?? message.other;
  return interpolate(template, {
    count: new Intl.NumberFormat(language).format(count),
    ...values,
  });
}
