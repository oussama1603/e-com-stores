import type { StoreTheme } from '@multistore/shared';
import type { CSSProperties } from 'react';
import { fontStack } from './fonts';

const RADIUS: Record<StoreTheme['radius'], string> = {
  none: '0px',
  small: '4px',
  medium: '8px',
  large: '16px',
};

/** h1 and h2 weights; "bold" is the original look (bold titles, semibold section titles). */
const HEADING_WEIGHT: Record<StoreTheme['headingWeight'], [string, string]> = {
  medium: ['500', '500'],
  semibold: ['600', '600'],
  bold: ['700', '600'],
};

const SECTION_Y: Record<StoreTheme['spacing'], string> = {
  compact: '40px',
  comfortable: '64px',
  spacious: '96px',
};

/**
 * The theme as CSS custom properties. Storefront components only use these
 * variables, so one theme JSON restyles the whole store.
 */
export function themeStyle(theme: StoreTheme): CSSProperties {
  const { colors } = theme;
  return {
    '--sf-primary': colors.primary,
    '--sf-primary-hover': colors.primaryHover,
    '--sf-on-primary': colors.onPrimary,
    '--sf-primary-soft': colors.primarySoft,
    '--sf-bg': colors.background,
    '--sf-surface': colors.surface,
    '--sf-text': colors.text,
    '--sf-muted': colors.mutedText,
    '--sf-border': colors.border,
    '--sf-radius': RADIUS[theme.radius],
    '--sf-button-radius': theme.buttonShape === 'pill' ? '9999px' : RADIUS[theme.radius],
    '--sf-h1-weight': HEADING_WEIGHT[theme.headingWeight][0],
    '--sf-h2-weight': HEADING_WEIGHT[theme.headingWeight][1],
    '--sf-section-y': SECTION_Y[theme.spacing],
    '--sf-font-heading': fontStack(theme.fonts.heading),
    '--sf-font-body': fontStack(theme.fonts.body),
  } as CSSProperties;
}
