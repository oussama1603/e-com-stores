/**
 * Storefront theme: the single JSON document that configures how a store looks.
 *
 * Every storefront is rendered from one shared library of section components;
 * the theme only chooses colors, fonts, shapes and which sections appear in
 * which order. The manual theme editor and the AI designer both write this
 * shape, and the API validates it before saving.
 */
import { z } from 'zod';

export const THEME_VERSION = 1;

/** Fonts the storefront can load. Arabic text falls back to a matching script font. */
export const THEME_FONTS = [
  { key: 'inter', label: 'Inter', category: 'sans' },
  { key: 'dm-sans', label: 'DM Sans', category: 'sans' },
  { key: 'poppins', label: 'Poppins', category: 'sans' },
  { key: 'montserrat', label: 'Montserrat', category: 'sans' },
  { key: 'playfair-display', label: 'Playfair Display', category: 'serif' },
  { key: 'lora', label: 'Lora', category: 'serif' },
  { key: 'merriweather', label: 'Merriweather', category: 'serif' },
  { key: 'system', label: 'System default', category: 'sans' },
] as const;
export type ThemeFontKey = (typeof THEME_FONTS)[number]['key'];
const FONT_KEYS = THEME_FONTS.map((f) => f.key) as [ThemeFontKey, ...ThemeFontKey[]];

export const THEME_SECTION_TYPES = [
  'hero',
  'featuredProducts',
  'categories',
  'banner',
  'features',
  'richText',
] as const;
export type ThemeSectionType = (typeof THEME_SECTION_TYPES)[number];

export const MAX_THEME_SECTIONS = 12;

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, { error: 'Use a 6-digit hex color such as #7C3AED' })
  .transform((v) => v.toUpperCase());

export const themeColorsSchema = z.object({
  /** Buttons, links and accents. */
  primary: hexColor,
  /** Hover and pressed states of primary elements. */
  primaryHover: hexColor,
  /** Text and icons placed on the primary color. */
  onPrimary: hexColor,
  /** Light tint used for badges, banners and highlights. */
  primarySoft: hexColor,
  /** Page background. */
  background: hexColor,
  /** Cards, header and footer backgrounds. */
  surface: hexColor,
  text: hexColor,
  mutedText: hexColor,
  border: hexColor,
});
export type ThemeColors = z.infer<typeof themeColorsSchema>;

/** Optional text that replaces the translated default of a section. */
const overrideText = (max: number) => z.string().trim().max(max).nullable().default(null);

const sectionBase = {
  /** Stable key used by the editor to reorder and edit sections. */
  id: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-zA-Z0-9_-]+$/),
  enabled: z.boolean().default(true),
};

/** A picture the store owner uploaded; never one taken from a reference design. */
const sectionImageSchema = z.object({
  url: z.string().trim().min(1).max(500),
  storageKey: z.string().trim().max(300),
});

/** Most extra banner pictures after the main one; they change every few seconds. */
export const MAX_HERO_SLIDES = 5;

const heroSectionSchema = z.object({
  ...sectionBase,
  type: z.literal('hero'),
  /** cover: a wide photo fills the whole banner, the text sits on its calm side. */
  layout: z.enum(['centered', 'split', 'fullBleed', 'cover']).default('split'),
  /** tinted: the brand color behind the text; light: the plain page background. */
  background: z.enum(['tinted', 'light']).default('tinted'),
  heading: overrideText(120),
  subheading: overrideText(240),
  ctaLabel: overrideText(40),
  /** The main banner picture (uploaded or made by AI). */
  image: sectionImageSchema.nullable().default(null),
  /** More uploaded pictures: the banner shows them in turn with the main one. */
  slides: z.array(sectionImageSchema).max(MAX_HERO_SLIDES).default([]),
  /** The heading scrolls across the banner from right to left, in a loop. */
  marquee: z.boolean().default(false),
});

const featuredProductsSectionSchema = z.object({
  ...sectionBase,
  type: z.literal('featuredProducts'),
  heading: overrideText(120),
  limit: z.number().int().min(2).max(12).default(8),
  columns: z.number().int().min(2).max(4).default(4),
});

const categoriesSectionSchema = z.object({
  ...sectionBase,
  type: z.literal('categories'),
  heading: overrideText(120),
  layout: z.enum(['grid', 'pills']).default('grid'),
  limit: z.number().int().min(2).max(12).default(6),
});

const bannerSectionSchema = z.object({
  ...sectionBase,
  type: z.literal('banner'),
  style: z.enum(['solid', 'soft', 'outline']).default('soft'),
  heading: overrideText(120),
  text: overrideText(300),
  ctaLabel: overrideText(40),
});

const featuresSectionSchema = z.object({
  ...sectionBase,
  type: z.literal('features'),
  style: z.enum(['plain', 'cards']).default('plain'),
});

const richTextSectionSchema = z.object({
  ...sectionBase,
  type: z.literal('richText'),
  heading: overrideText(120),
  body: z.string().trim().max(4000).default(''),
  align: z.enum(['start', 'center']).default('center'),
});

export const themeSectionSchema = z.discriminatedUnion('type', [
  heroSectionSchema,
  featuredProductsSectionSchema,
  categoriesSectionSchema,
  bannerSectionSchema,
  featuresSectionSchema,
  richTextSectionSchema,
]);
export type ThemeSection = z.infer<typeof themeSectionSchema>;
export type ThemeSectionOf<T extends ThemeSectionType> = Extract<ThemeSection, { type: T }>;

export const storeThemeSchema = z.object({
  version: z.literal(THEME_VERSION).default(THEME_VERSION),
  colors: themeColorsSchema,
  fonts: z.object({
    heading: z.enum(FONT_KEYS),
    body: z.enum(FONT_KEYS),
  }),
  /** Corner rounding of buttons, cards and inputs. */
  radius: z.enum(['none', 'small', 'medium', 'large']).default('medium'),
  /** Vertical rhythm between and inside sections. */
  spacing: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
  /** rounded follows `radius`; pill makes every button fully round at the ends. */
  buttonShape: z.enum(['rounded', 'pill']).default('rounded'),
  /** Weight of page and section titles. */
  headingWeight: z.enum(['medium', 'semibold', 'bold']).default('bold'),
  /** Where home page section titles sit. */
  headingAlign: z.enum(['start', 'center']).default('start'),
  header: z.object({
    /** bar: one slim row, logo left, small links in the middle, icons right. */
    layout: z.enum(['classic', 'centered', 'minimal', 'bar']).default('classic'),
    /** "primary" paints the header in the primary color, "dark" in the text color. */
    style: z.enum(['light', 'primary', 'dark']).default('light'),
    sticky: z.boolean().default(true),
    showSearch: z.boolean().default(true),
  }),
  productCard: z.object({
    style: z.enum(['minimal', 'bordered', 'elevated']).default('bordered'),
    imageAspect: z.enum(['square', 'portrait', 'landscape']).default('square'),
  }),
  footer: z.object({
    layout: z.enum(['simple', 'columns']).default('columns'),
    style: z.enum(['light', 'dark']).default('light'),
  }),
  sections: z
    .array(themeSectionSchema)
    .min(1, { error: 'The home page needs at least one section' })
    .max(MAX_THEME_SECTIONS, { error: `At most ${MAX_THEME_SECTIONS} sections` })
    .refine((sections) => new Set(sections.map((s) => s.id)).size === sections.length, {
      error: 'Section ids must be unique',
    }),
});
export type StoreTheme = z.infer<typeof storeThemeSchema>;
/** What callers may send: defaults fill in anything left out. */
export type StoreThemeInput = z.input<typeof storeThemeSchema>;

/** The built-in purple and white template every store starts with. */
export function createDefaultTheme(): StoreTheme {
  return storeThemeSchema.parse({
    colors: {
      primary: '#7C3AED',
      primaryHover: '#6D28D9',
      onPrimary: '#FFFFFF',
      primarySoft: '#EDE9FE',
      background: '#FCFBFF',
      surface: '#FFFFFF',
      text: '#0F172A',
      mutedText: '#64748B',
      border: '#E2E8F0',
    },
    fonts: { heading: 'poppins', body: 'inter' },
    radius: 'large',
    header: {},
    productCard: { style: 'elevated' },
    footer: {},
    sections: [
      { id: 'hero', type: 'hero' },
      { id: 'categories', type: 'categories' },
      { id: 'featured', type: 'featuredProducts' },
      { id: 'banner', type: 'banner', style: 'solid' },
      { id: 'features', type: 'features', style: 'cards' },
    ],
  } satisfies StoreThemeInput);
}

/**
 * Reads a theme stored in the database. Anything missing or invalid (an older
 * row, a manual database edit) falls back to the default template instead of
 * breaking the storefront.
 */
export function parseStoreTheme(value: unknown): StoreTheme {
  const result = storeThemeSchema.safeParse(value);
  return result.success ? result.data : createDefaultTheme();
}
