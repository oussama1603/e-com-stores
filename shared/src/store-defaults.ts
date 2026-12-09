/**
 * Everything a store gets at creation, so it is a complete, working shop from
 * the first second: a theme, settings and footer pages in its language, and
 * shipping methods priced in its currency.
 */
import { FALLBACK_SHIPPING_PRICES, getCurrency } from './constants/currencies.js';
import { getDefaultCurrency, isCurrencyForLanguage } from './constants/languages.js';
import { getMessages } from './locales/index.js';
import { createDefaultSettings, type StoreSettings } from './schemas/store-settings.js';
import { createDefaultTheme, type StoreTheme } from './schemas/theme.js';

export interface DefaultShippingMethod {
  name: string;
  description: string;
  price: number;
  minDays: number;
  maxDays: number;
  position: number;
}

export function createDefaultShippingMethods(
  language: string,
  currency: string,
): DefaultShippingMethod[] {
  const { shipping } = getMessages(language).defaults;
  const prices = getCurrency(currency)?.shipping ?? FALLBACK_SHIPPING_PRICES;
  return [
    {
      name: shipping.standardName,
      description: shipping.standardDescription,
      price: prices.standard,
      minDays: 3,
      maxDays: 5,
      position: 0,
    },
    {
      name: shipping.expressName,
      description: shipping.expressDescription,
      price: prices.express,
      minDays: 1,
      maxDays: 2,
      position: 1,
    },
  ];
}

export interface StoreBlueprint {
  currency: string;
  theme: StoreTheme;
  settings: StoreSettings;
  shippingMethods: DefaultShippingMethod[];
}

/**
 * The full starting configuration for a store named `name` in `language`.
 * `currency` must be one the language offers; anything else falls back to its default.
 */
export function createStoreBlueprint(
  name: string,
  language: string,
  currency?: string,
): StoreBlueprint {
  if (!currency || !isCurrencyForLanguage(language, currency)) {
    currency = getDefaultCurrency(language);
  }
  return {
    currency,
    theme: createDefaultTheme(),
    settings: createDefaultSettings(language, name),
    shippingMethods: createDefaultShippingMethods(language, currency),
  };
}
