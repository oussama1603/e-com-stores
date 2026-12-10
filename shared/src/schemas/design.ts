/**
 * AI design from a reference.
 *
 * The AI looks at a picture of a design (an uploaded image, a website
 * screenshot or a Figma frame) and answers with an AiDesign: colors, fonts,
 * shapes and the order of home page sections, nothing else. applyAiDesign()
 * turns that answer into a full StoreTheme on top of the store's current one,
 * so the store keeps its own name, logo, texts, images and products.
 */
import { z } from 'zod';
import { storeTagsSchema } from './store-settings.js';
import {
  storeThemeSchema,
  THEME_FONTS,
  type StoreTheme,
  type ThemeColors,
  type ThemeFontKey,
  type ThemeSection,
  type ThemeSectionType,
} from './theme.js';

export const DESIGN_SOURCE_KINDS = ['image', 'url', 'figma'] as const;
export type DesignSourceKind = (typeof DESIGN_SOURCE_KINDS)[number];

/** Image types the AI designer accepts. */
export const DESIGN_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const DESIGN_IMAGE_MAX_MB = 8;

export const designUrlSchema = z
  .string()
  .trim()
  .min(1, { error: 'Enter the address of a website' })
  .max(2000, { error: 'This address is too long' })
  .transform((value) => (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`))
  .pipe(
    z.url({ protocol: /^https?$/, error: 'Enter a website address such as https://example.com' }),
  );

const FIGMA_LINK = /^https:\/\/(?:www\.)?figma\.com\/(?:file|design|proto)\/([A-Za-z0-9]{10,64})/;

export const figmaLinkSchema = z
  .string()
  .trim()
  .min(1, { error: 'Paste a Figma link' })
  .max(2000)
  .refine((value) => FIGMA_LINK.test(value), {
    error: 'Paste a link that starts with https://www.figma.com/design/ or /file/',
  });

/** File key and optional node ("1:2") from a Figma link; null when it is not one. */
export function parseFigmaLink(value: string): { fileKey: string; nodeId: string | null } | null {
  const match = FIGMA_LINK.exec(value.trim());
  if (!match?.[1]) return null;
  let nodeId: string | null = null;
  try {
    const raw = new URL(value.trim()).searchParams.get('node-id');
    if (raw && /^\d+[-:]\d+$/.test(raw)) nodeId = raw.replace('-', ':');
  } catch {
    // The pattern already matched, so only the query string can be odd; ignore it.
  }
  return { fileKey: match[1], nodeId };
}

/* What the AI answers */

/** Section types the AI may arrange. Rich text is left out: it needs the owner's own words. */
export const AI_SECTION_TYPES = [
  'hero',
  'featuredProducts',
  'categories',
  'banner',
  'features',
] as const satisfies readonly ThemeSectionType[];

/** Every variant name any section uses; applyAiDesign() keeps only the ones valid for its type. */
export const AI_SECTION_VARIANTS = [
  'centered',
  'split',
  'fullBleed',
  'grid',
  'pills',
  'solid',
  'soft',
  'outline',
  'plain',
  'cards',
] as const;

export const AI_MAX_SECTIONS = 7;

const FONT_KEYS = THEME_FONTS.map((f) => f.key) as [ThemeFontKey, ...ThemeFontKey[]];
const looseHex = z
  .string()
  .trim()
  .regex(/^#?[0-9a-fA-F]{6}$/)
  .transform((v) => `#${v.replace('#', '').toUpperCase()}`);

/**
 * Lenient on purpose: a field the model gets wrong falls back to null or a
 * default, and applyAiDesign() keeps the current theme's value for it,
 * instead of throwing the whole answer away.
 */
export const aiDesignSchema = z.object({
  summary: z.string().trim().max(300).catch(''),
  colors: z
    .object({
      primary: looseHex.nullable().catch(null),
      primaryHover: looseHex.nullable().catch(null),
      onPrimary: looseHex.nullable().catch(null),
      primarySoft: looseHex.nullable().catch(null),
      background: looseHex.nullable().catch(null),
      surface: looseHex.nullable().catch(null),
      text: looseHex.nullable().catch(null),
      mutedText: looseHex.nullable().catch(null),
      border: looseHex.nullable().catch(null),
    })
    .catch({
      primary: null,
      primaryHover: null,
      onPrimary: null,
      primarySoft: null,
      background: null,
      surface: null,
      text: null,
      mutedText: null,
      border: null,
    }),
  fonts: z
    .object({
      heading: z.enum(FONT_KEYS).nullable().catch(null),
      body: z.enum(FONT_KEYS).nullable().catch(null),
    })
    .catch({ heading: null, body: null }),
  radius: z.enum(['none', 'small', 'medium', 'large']).nullable().catch(null),
  spacing: z.enum(['compact', 'comfortable', 'spacious']).nullable().catch(null),
  buttonShape: z.enum(['rounded', 'pill']).nullable().catch(null),
  headingWeight: z.enum(['medium', 'semibold', 'bold']).nullable().catch(null),
  headingAlign: z.enum(['start', 'center']).nullable().catch(null),
  header: z
    .object({
      layout: z.enum(['classic', 'centered', 'minimal', 'bar']).nullable().catch(null),
      style: z.enum(['light', 'primary', 'dark']).nullable().catch(null),
    })
    .catch({ layout: null, style: null }),
  heroBackground: z.enum(['tinted', 'light']).nullable().catch(null),
  productCard: z
    .object({
      style: z.enum(['minimal', 'bordered', 'elevated']).nullable().catch(null),
      imageAspect: z.enum(['square', 'portrait', 'landscape']).nullable().catch(null),
    })
    .catch({ style: null, imageAspect: null }),
  footer: z
    .object({
      layout: z.enum(['simple', 'columns']).nullable().catch(null),
      style: z.enum(['light', 'dark']).nullable().catch(null),
    })
    .catch({ layout: null, style: null }),
  sections: z
    .array(
      z.object({
        type: z.enum(AI_SECTION_TYPES).catch('featuredProducts'),
        variant: z.enum(AI_SECTION_VARIANTS).nullable().catch(null),
      }),
    )
    .catch([]),
});
export type AiDesign = z.infer<typeof aiDesignSchema>;

/**
 * JSON schema of the answer, sent to the model as its required output format.
 * Written by hand (not generated) so it only uses keywords every provider
 * understands: object, array, string, enum and nullable through anyOf-free
 * "type" lists.
 */
export const AI_DESIGN_JSON_SCHEMA = (() => {
  const color = {
    type: 'string',
    description: 'A 6-digit hex color such as #1F2937',
  };
  const choice = (values: readonly string[], description: string) => ({
    type: 'string',
    enum: [...values],
    description,
  });
  return {
    type: 'object',
    properties: {
      summary: {
        type: 'string',
        description:
          'One sentence (max 200 characters) describing the visual style, e.g. "Dark, minimal and bold, with sharp corners and a serif headline font".',
      },
      colors: {
        type: 'object',
        properties: {
          primary: { ...color, description: 'Main accent: buttons, links, highlights.' },
          primaryHover: { ...color, description: 'A darker shade of primary for hover.' },
          onPrimary: { ...color, description: 'Text color placed on primary buttons.' },
          primarySoft: { ...color, description: 'A very light tint of primary for badges.' },
          background: { ...color, description: 'Page background.' },
          surface: { ...color, description: 'Cards, header and footer background.' },
          text: { ...color, description: 'Main text color.' },
          mutedText: { ...color, description: 'Secondary text color.' },
          border: { ...color, description: 'Lines and borders.' },
        },
        required: [
          'primary',
          'primaryHover',
          'onPrimary',
          'primarySoft',
          'background',
          'surface',
          'text',
          'mutedText',
          'border',
        ],
      },
      fonts: {
        type: 'object',
        properties: {
          heading: choice(FONT_KEYS, 'Closest available font for headings.'),
          body: choice(FONT_KEYS, 'Closest available font for body text.'),
        },
        required: ['heading', 'body'],
      },
      radius: choice(['none', 'small', 'medium', 'large'], 'Corner rounding of buttons and cards.'),
      spacing: choice(['compact', 'comfortable', 'spacious'], 'Amount of white space.'),
      buttonShape: choice(
        ['rounded', 'pill'],
        'pill: buttons fully round at both ends; rounded: buttons follow the corner rounding.',
      ),
      headingWeight: choice(
        ['medium', 'semibold', 'bold'],
        'Weight of the big titles: medium (500), semibold (600) or bold (700 and above).',
      ),
      headingAlign: choice(['start', 'center'], 'Alignment of section titles on the home page.'),
      header: {
        type: 'object',
        properties: {
          layout: choice(
            ['classic', 'centered', 'minimal', 'bar'],
            'classic: logo left, menu right, search box; centered: logo in the middle above the menu; minimal: logo and icons only; bar: one slim row (about 44 to 56 px tall) with the logo left, small menu links spread in the middle and icons right.',
          ),
          style: choice(
            ['light', 'primary', 'dark'],
            'Background of the top navigation bar. light: white or light grey; primary: the brand color; dark: black or near-black.',
          ),
        },
        required: ['layout', 'style'],
      },
      heroBackground: choice(
        ['tinted', 'light'],
        'Behind the main intro text at the top of the page. light: plain white or light grey (often with a big product photo); tinted: a colored block.',
      ),
      productCard: {
        type: 'object',
        properties: {
          style: choice(['minimal', 'bordered', 'elevated'], 'How product cards are framed.'),
          imageAspect: choice(['square', 'portrait', 'landscape'], 'Shape of product images.'),
        },
        required: ['style', 'imageAspect'],
      },
      footer: {
        type: 'object',
        properties: {
          layout: choice(['simple', 'columns'], 'Footer layout.'),
          style: choice(['light', 'dark'], 'Footer background.'),
        },
        required: ['layout', 'style'],
      },
      sections: {
        type: 'array',
        description: `Home page sections from top to bottom, ${String(2)} to ${String(AI_MAX_SECTIONS)} items.`,
        items: {
          type: 'object',
          properties: {
            type: choice(
              AI_SECTION_TYPES,
              'hero: large intro; featuredProducts: product grid; categories: category tiles; banner: promotional strip; features: shipping/returns/support highlights.',
            ),
            variant: choice(
              AI_SECTION_VARIANTS,
              'hero: centered | split | fullBleed; categories: grid | pills; banner: solid | soft | outline; features: plain | cards; featuredProducts: grid.',
            ),
          },
          required: ['type', 'variant'],
        },
      },
    },
    required: [
      'summary',
      'colors',
      'fonts',
      'radius',
      'spacing',
      'buttonShape',
      'headingWeight',
      'headingAlign',
      'header',
      'heroBackground',
      'productCard',
      'footer',
      'sections',
    ],
  } as const;
})();

/* Color helpers */

function channel(hex: string, offset: number): number {
  return Number.parseInt(hex.slice(offset, offset + 2), 16);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const c = channel(hex, offset) / 255;
    return c <= 0.039_28 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #RRGGBB colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

/** Mixes a color toward another; amount 0 keeps a, 1 gives b. */
export function mixColors(a: string, b: string, amount: number): string {
  const mixed = [1, 3, 5].map((offset) =>
    Math.round(channel(a, offset) + (channel(b, offset) - channel(a, offset)) * amount)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${mixed.join('')}`.toUpperCase();
}

const DARK_TEXT = '#0F172A';
const LIGHT_TEXT = '#F8FAFC';

/** Whichever of near-black and near-white reads better on the color. */
function readableOn(color: string): string {
  return contrastRatio(color, DARK_TEXT) >= contrastRatio(color, LIGHT_TEXT)
    ? DARK_TEXT
    : LIGHT_TEXT;
}

/**
 * Keeps an AI palette readable: body text at least 4.5:1 on the background
 * and the surface, muted text at least 3:1, and button text chosen for its
 * button. Customers must always be able to read the shop, whatever the
 * reference looked like.
 */
export function ensureReadableColors(colors: ThemeColors): ThemeColors {
  const result = { ...colors };
  if (contrastRatio(result.text, result.background) < 4.5) {
    result.text = readableOn(result.background);
  }
  if (contrastRatio(result.text, result.surface) < 4.5) {
    result.surface = result.background;
  }
  if (contrastRatio(result.mutedText, result.background) < 3) {
    result.mutedText = mixColors(result.text, result.background, 0.35);
  }
  if (contrastRatio(result.onPrimary, result.primary) < 4.5) {
    result.onPrimary = readableOn(result.primary);
  }
  if (result.primaryHover === result.primary) {
    result.primaryHover = mixColors(
      result.primary,
      readableOn(result.primary) === DARK_TEXT ? '#FFFFFF' : '#000000',
      0.2,
    );
  }
  return result;
}

/* Turning the answer into a theme */

function variantFor(type: ThemeSectionType, variant: AiDesign['sections'][number]['variant']) {
  const allowed: Partial<Record<ThemeSectionType, readonly string[]>> = {
    hero: ['centered', 'split', 'fullBleed'],
    categories: ['grid', 'pills'],
    banner: ['solid', 'soft', 'outline'],
    features: ['plain', 'cards'],
  };
  return variant && allowed[type]?.includes(variant) ? variant : null;
}

/** The variant field of each section type, as named in theme.ts. */
const VARIANT_FIELD: Partial<Record<ThemeSectionType, 'layout' | 'style'>> = {
  hero: 'layout',
  categories: 'layout',
  banner: 'style',
  features: 'style',
};

function buildSections(design: AiDesign, base: StoreTheme): ThemeSection[] {
  const seen = new Map<ThemeSectionType, number>();
  const sections: ThemeSection[] = [];

  for (const { type, variant } of design.sections.slice(0, AI_MAX_SECTIONS)) {
    const count = seen.get(type) ?? 0;
    // One of each, except banners, which designs often repeat.
    if (count > 0 && type !== 'banner') continue;
    seen.set(type, count + 1);

    // Start from the store's own section of this type, so its texts and images stay.
    const existing = base.sections.filter((s) => s.type === type)[count];
    const id = existing?.id ?? (count === 0 ? type : `${type}-${String(count + 1)}`);
    const next: Record<string, unknown> = { ...(existing ?? { type }), id, type, enabled: true };
    const field = VARIANT_FIELD[type];
    const chosen = variantFor(type, variant);
    if (field && chosen) next[field] = chosen;
    if (type === 'hero' && design.heroBackground) next.background = design.heroBackground;
    sections.push(next as ThemeSection);
  }

  // A shop home page always shows products.
  if (!sections.some((s) => s.type === 'featuredProducts')) {
    const existing = base.sections.find((s) => s.type === 'featuredProducts');
    sections.splice(Math.min(1, sections.length), 0, {
      ...(existing ?? {
        id: 'featured',
        type: 'featuredProducts',
        heading: null,
        limit: 8,
        columns: 4,
      }),
      enabled: true,
    } as ThemeSection);
  }

  // Sections the owner wrote themself (rich text) are kept at the end.
  for (const section of base.sections) {
    if (section.type === 'richText' && !sections.some((s) => s.id === section.id)) {
      sections.push(section);
    }
  }
  return sections;
}

/**
 * Applies the AI's answer to a copy of the current theme. Only looks change:
 * texts, the hero image and every other piece of store content come from
 * `base`. Whatever the answer leaves out or gets wrong keeps its current value.
 */
export function applyAiDesign(design: AiDesign, base: StoreTheme): StoreTheme {
  const colors = { ...base.colors };
  for (const key of Object.keys(colors) as (keyof ThemeColors)[]) {
    const value = design.colors[key];
    if (value) colors[key] = value;
  }

  const theme: StoreTheme = {
    ...base,
    colors: ensureReadableColors(colors),
    fonts: {
      heading: design.fonts.heading ?? base.fonts.heading,
      body: design.fonts.body ?? base.fonts.body,
    },
    radius: design.radius ?? base.radius,
    spacing: design.spacing ?? base.spacing,
    buttonShape: design.buttonShape ?? base.buttonShape,
    headingWeight: design.headingWeight ?? base.headingWeight,
    headingAlign: design.headingAlign ?? base.headingAlign,
    header: {
      ...base.header,
      layout: design.header.layout ?? base.header.layout,
      style: design.header.style ?? base.header.style,
    },
    productCard: {
      style: design.productCard.style ?? base.productCard.style,
      imageAspect: design.productCard.imageAspect ?? base.productCard.imageAspect,
    },
    footer: {
      layout: design.footer.layout ?? base.footer.layout,
      style: design.footer.style ?? base.footer.style,
    },
    sections: design.sections.length > 0 ? buildSections(design, base) : base.sections,
  };
  // Final check against the real schema; anything odd falls back to the current theme.
  const parsed = storeThemeSchema.safeParse(theme);
  return parsed.success ? parsed.data : base;
}

/* API shapes */

export interface DesignCapabilities {
  /** An AI provider is configured (for Gemini: GEMINI_API_KEY is set). */
  ai: boolean;
  provider: string;
  /** Website screenshots work (Playwright's Chromium is installed). */
  url: boolean;
  /** FIGMA_ACCESS_TOKEN is set. */
  figma: boolean;
  /** Banner pictures can be made (Cloudflare Workers AI is set up). */
  banner: boolean;
}

/** POST /api/stores/:storeId/design/banner */
export const bannerRequestSchema = z.object({
  tags: storeTagsSchema.refine((t) => t.length > 0, { error: 'Add at least one tag' }),
  /** Put the picture in the published home page banner right away (new stores). */
  apply: z.boolean().default(false),
});
export type BannerRequest = z.input<typeof bannerRequestSchema>;

export interface BannerResult {
  image: { url: string; storageKey: string };
  tags: string[];
}

export interface DesignState {
  theme: StoreTheme;
  /** Unpublished theme being previewed; null when there is none. */
  draft: StoreTheme | null;
  /** Short-lived token that lets the storefront preview show the draft. */
  previewToken: string | null;
  capabilities: DesignCapabilities;
  /** The store's tags, for making a new banner picture. */
  tags: string[];
}

export interface DesignGenerateResult {
  draft: StoreTheme;
  /** The AI's one-line description of the style it found. */
  summary: string;
  previewToken: string;
}

/** Error codes the design endpoints answer with, besides the usual ones. */
export const DESIGN_ERROR_CODES = {
  busy: 'AI_BUSY',
  notConfigured: 'AI_NOT_CONFIGURED',
  failed: 'AI_FAILED',
  sourceFailed: 'DESIGN_SOURCE_FAILED',
} as const;
