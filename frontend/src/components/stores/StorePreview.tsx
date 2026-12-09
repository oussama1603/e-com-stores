'use client';

import { getLanguage, getMessages, interpolate, type StoreTheme } from '@multistore/shared';
import { ImageIcon, Search, ShoppingBag } from 'lucide-react';

/**
 * A small, non-interactive picture of the storefront home page, drawn with the
 * store's theme colors and translated text, so the owner sees the language and
 * reading direction before creating the store.
 */
export function StorePreview({
  name,
  language,
  theme,
}: {
  name: string;
  language: string;
  theme: StoreTheme;
}) {
  const t = getMessages(language);
  const { dir } = getLanguage(language);
  const { colors } = theme;
  const storeName = name.trim() || t.common.shop;

  return (
    <div
      dir={dir}
      lang={language}
      aria-hidden
      className="overflow-hidden rounded-lg border text-start select-none"
      style={{ borderColor: colors.border, background: colors.background, color: colors.text }}
    >
      <div
        className="flex items-center gap-3 border-b px-4 py-3"
        style={{ borderColor: colors.border, background: colors.background }}
      >
        <span className="min-w-0 truncate text-sm font-semibold">{storeName}</span>
        <nav className="ms-auto hidden gap-3 text-xs sm:flex" style={{ color: colors.mutedText }}>
          <span>{t.common.home}</span>
          <span>{t.common.shop}</span>
          <span>{t.common.contact}</span>
        </nav>
        <span
          className="flex items-center gap-2 sm:ms-0 ms-auto"
          style={{ color: colors.mutedText }}
        >
          <Search className="size-3.5" />
          <ShoppingBag className="size-3.5" />
        </span>
      </div>

      <div className="px-4 py-6" style={{ background: colors.primarySoft }}>
        <p className="text-base leading-snug font-semibold" style={{ color: colors.primaryHover }}>
          {interpolate(t.home.heroTitle, { store: storeName })}
        </p>
        <p className="mt-1 text-xs" style={{ color: colors.mutedText }}>
          {t.home.heroSubtitle}
        </p>
        <span
          className="mt-3 inline-block rounded-md px-3 py-1.5 text-xs font-medium"
          style={{ background: colors.primary, color: colors.onPrimary }}
        >
          {t.home.heroCta}
        </span>
      </div>

      <div className="px-4 py-4">
        <p className="mb-2 text-xs font-semibold">{t.home.featuredTitle}</p>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-md border p-1.5"
              style={{ borderColor: colors.border, background: colors.surface }}
            >
              <div
                className="flex aspect-square items-center justify-center rounded"
                style={{ background: colors.background, color: colors.border }}
              >
                <ImageIcon className="size-4" />
              </div>
              <div
                className="mt-1.5 h-1.5 w-3/4 rounded-full"
                style={{ background: colors.border }}
              />
              <div
                className="mt-1 h-1.5 w-1/3 rounded-full"
                style={{ background: colors.primary, opacity: 0.6 }}
              />
            </div>
          ))}
        </div>
      </div>

      <div
        className="flex flex-wrap gap-x-3 gap-y-1 border-t px-4 py-2.5 text-[11px]"
        style={{ borderColor: colors.border, background: colors.surface, color: colors.mutedText }}
      >
        <span>{t.footer.about}</span>
        <span>{t.footer.shippingReturns}</span>
        <span>{t.footer.privacy}</span>
      </div>
    </div>
  );
}
