'use client';

import {
  ensureReadableColors,
  MAX_THEME_SECTIONS,
  mixColors,
  THEME_FONTS,
  themeSectionSchema,
  type ThemeSectionType,
  type StoreTheme,
  type ThemeColors,
  type ThemeSection,
} from '@multistore/shared';
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { SectionEditor } from './SectionEditor';

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: 'primary', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Cards and header' },
  { key: 'text', label: 'Text' },
];

const MORE_COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: 'primaryHover', label: 'Accent on hover' },
  { key: 'onPrimary', label: 'Text on accent' },
  { key: 'primarySoft', label: 'Soft accent tint' },
  { key: 'mutedText', label: 'Secondary text' },
  { key: 'border', label: 'Borders' },
];

const ADDABLE_SECTIONS: ThemeSectionType[] = [
  'richText',
  'banner',
  'featuredProducts',
  'categories',
  'features',
  'hero',
];

/** A new section with its defaults and an id no other section uses. */
function newSection(type: ThemeSectionType, taken: ThemeSection[]): ThemeSection {
  let n = 1;
  while (taken.some((s) => s.id === `${type}-${n}`)) n += 1;
  return themeSectionSchema.parse({ id: `${type}-${n}`, type });
}

export const SECTION_LABELS: Record<ThemeSection['type'], string> = {
  hero: 'Hero',
  featuredProducts: 'Featured products',
  categories: 'Categories',
  banner: 'Banner',
  features: 'Store highlights',
  richText: 'Text block',
};

function Group({ title, index, children }: { title: string; index: number; children: ReactNode }) {
  return (
    <fieldset style={stagger(index)} className="enter-up flex flex-col gap-3">
      <legend className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-2.5">
      <input
        id={id}
        type="color"
        value={value.toLowerCase()}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="size-9 shrink-0 cursor-pointer rounded-md border border-slate-200 bg-white p-0.5"
      />
      <label htmlFor={id} className="min-w-0 flex-1">
        <span className="block text-sm text-slate-700">{label}</span>
        <span className="block font-mono text-xs text-slate-400" dir="ltr">
          {value}
        </span>
      </label>
    </div>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm text-slate-700">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'h-8 cursor-pointer rounded-md border px-2.5 text-xs font-medium transition-colors duration-(--motion-duration)',
                active
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FontSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: StoreTheme['fonts']['heading'];
  onChange: (value: StoreTheme['fonts']['heading']) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-slate-700">
        {label}
      </label>
      <Select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as StoreTheme['fonts']['heading'])}
      >
        {THEME_FONTS.map((font) => (
          <option key={font.key} value={font.key}>
            {font.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

function SectionList({
  sections,
  onChange,
  storeId,
  storeName,
  language,
}: {
  sections: ThemeSection[];
  onChange: (sections: ThemeSection[]) => void;
  storeId: string;
  storeName: string;
  language: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const full = sections.length >= MAX_THEME_SECTIONS;

  function move(index: number, delta: number) {
    const next = [...sections];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    onChange(next);
  }
  const visible = sections.filter((s) => s.enabled).length;

  return (
    <ul className="flex flex-col gap-1.5">
      {sections.map((section, index) => (
        <li
          key={section.id}
          className={cn(
            'rounded-lg border transition-[opacity,border-color] duration-(--motion-duration)',
            section.enabled ? 'border-slate-200 bg-white' : 'border-dashed border-slate-200',
            open === section.id && 'border-violet-300 ring-1 ring-violet-200',
          )}
        >
          <div
            className={cn('flex items-center gap-1 px-3 py-2', !section.enabled && 'opacity-60')}
          >
            <button
              type="button"
              aria-expanded={open === section.id}
              onClick={() => setOpen(open === section.id ? null : section.id)}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-start text-sm text-slate-800"
            >
              <ChevronDown
                className={cn(
                  'size-3.5 shrink-0 text-slate-400 transition-transform duration-(--motion-duration)',
                  open !== section.id && '-rotate-90 rtl:rotate-90',
                )}
                aria-hidden
              />
              <span className="truncate">{SECTION_LABELS[section.type]}</span>
            </button>
            {[
              {
                label: 'Move up',
                icon: <ArrowUp />,
                disabled: index === 0,
                run: () => move(index, -1),
              },
              {
                label: 'Move down',
                icon: <ArrowDown />,
                disabled: index === sections.length - 1,
                run: () => move(index, 1),
              },
              {
                label: 'Edit section',
                icon: <Pencil />,
                disabled: false,
                run: () => setOpen(open === section.id ? null : section.id),
              },
              {
                label: section.enabled ? 'Hide section' : 'Show section',
                icon: section.enabled ? <Eye /> : <EyeOff />,
                // The home page needs at least one visible section.
                disabled: section.enabled && visible <= 1,
                run: () =>
                  onChange(
                    sections.map((s) => (s.id === section.id ? { ...s, enabled: !s.enabled } : s)),
                  ),
              },
              {
                label: 'Remove section',
                icon: <Trash2 />,
                // Same rule: removing the last visible section would leave an empty page.
                disabled: section.enabled && visible <= 1,
                run: () => {
                  onChange(sections.filter((s) => s.id !== section.id));
                  if (open === section.id) setOpen(null);
                },
              },
            ].map((action) => (
              <button
                key={action.label}
                type="button"
                aria-label={`${action.label}: ${SECTION_LABELS[section.type]}`}
                title={action.label}
                disabled={action.disabled}
                onClick={action.run}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 [&>svg]:size-3.5"
              >
                {action.icon}
              </button>
            ))}
          </div>
          {open === section.id ? (
            <SectionEditor
              section={section}
              storeId={storeId}
              storeName={storeName}
              language={language}
              onChange={(next) => onChange(sections.map((s) => (s.id === next.id ? next : s)))}
            />
          ) : null}
        </li>
      ))}
      <li>
        {adding ? (
          <div className="flex flex-col gap-2 rounded-lg border border-dashed border-violet-300 bg-violet-50/40 p-3">
            <span className="text-xs font-medium text-slate-600">Add a section</span>
            <div className="grid grid-cols-2 gap-1.5">
              {ADDABLE_SECTIONS.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    const section = newSection(type, sections);
                    onChange([...sections, section]);
                    setOpen(section.id);
                    setAdding(false);
                  }}
                  className="h-8 cursor-pointer rounded-md border border-slate-200 bg-white px-2 text-start text-xs font-medium text-slate-700 hover:border-violet-400 hover:text-violet-700"
                >
                  {SECTION_LABELS[type]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="cursor-pointer self-start border-0 bg-transparent p-0 text-xs text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={full}
            onClick={() => setAdding(true)}
            className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-transparent text-sm font-medium text-slate-600 transition-colors hover:border-violet-400 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:size-4"
          >
            <Plus />
            {full ? `At most ${MAX_THEME_SECTIONS} sections` : 'Add section'}
          </button>
        )}
      </li>
    </ul>
  );
}

/**
 * The theme editor: every color, fonts, shapes, and the home page sections
 * with their own texts, options and images. Edits go to the draft.
 */
export function ThemeAdjustments({
  theme,
  onChange,
  storeId,
  storeName,
  language,
}: {
  theme: StoreTheme;
  onChange: (theme: StoreTheme) => void;
  storeId: string;
  storeName: string;
  language: string;
}) {
  const [moreColors, setMoreColors] = useState(false);
  function setColor(key: keyof ThemeColors, value: string) {
    const colors = { ...theme.colors, [key]: value };
    // A new accent gets a matching hover shade, tint and readable button text,
    // and text that would be hard to read is corrected right away.
    if (key === 'primary') {
      colors.primaryHover = value;
      colors.primarySoft = mixColors(value, '#FFFFFF', 0.88);
      colors.onPrimary = '#FFFFFF';
    }
    onChange({ ...theme, colors: ensureReadableColors(colors) });
  }

  return (
    <div className="flex flex-col gap-6">
      <Group title="Colors" index={0}>
        <div className="grid grid-cols-2 gap-3">
          {COLOR_FIELDS.map(({ key, label }) => (
            <ColorInput
              key={key}
              label={label}
              value={theme.colors[key]}
              onChange={(value) => setColor(key, value)}
            />
          ))}
        </div>
        <button
          type="button"
          aria-expanded={moreColors}
          onClick={() => setMoreColors((v) => !v)}
          className="flex cursor-pointer items-center gap-1 self-start border-0 bg-transparent p-0 text-xs font-medium text-violet-700 hover:text-violet-900"
        >
          <ChevronDown
            className={cn(
              'size-3.5 transition-transform',
              !moreColors && '-rotate-90 rtl:rotate-90',
            )}
            aria-hidden
          />
          {moreColors ? 'Fewer colors' : 'More colors'}
        </button>
        {moreColors ? (
          <div className="grid grid-cols-2 gap-3">
            {MORE_COLOR_FIELDS.map(({ key, label }) => (
              <ColorInput
                key={key}
                label={label}
                value={theme.colors[key]}
                onChange={(value) => setColor(key, value)}
              />
            ))}
          </div>
        ) : null}
        <p className="text-xs text-slate-500">
          Text colors are corrected automatically when they would be hard to read. Changing the
          accent also updates its hover shade, tint and text.
        </p>
      </Group>

      <Group title="Fonts" index={1}>
        <div className="grid grid-cols-2 gap-3">
          <FontSelect
            label="Headings"
            value={theme.fonts.heading}
            onChange={(heading) => onChange({ ...theme, fonts: { ...theme.fonts, heading } })}
          />
          <FontSelect
            label="Text"
            value={theme.fonts.body}
            onChange={(body) => onChange({ ...theme, fonts: { ...theme.fonts, body } })}
          />
        </div>
      </Group>

      <Group title="Shape and layout" index={2}>
        <Choice
          label="Corners"
          value={theme.radius}
          options={[
            { value: 'none', label: 'Square' },
            { value: 'small', label: 'Small' },
            { value: 'medium', label: 'Medium' },
            { value: 'large', label: 'Round' },
          ]}
          onChange={(radius) => onChange({ ...theme, radius })}
        />
        <Choice
          label="Spacing"
          value={theme.spacing}
          options={[
            { value: 'compact', label: 'Compact' },
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'spacious', label: 'Spacious' },
          ]}
          onChange={(spacing) => onChange({ ...theme, spacing })}
        />
        <Choice
          label="Buttons"
          value={theme.buttonShape}
          options={[
            { value: 'rounded', label: 'Rounded' },
            { value: 'pill', label: 'Pill' },
          ]}
          onChange={(buttonShape) => onChange({ ...theme, buttonShape })}
        />
        <Choice
          label="Title weight"
          value={theme.headingWeight}
          options={[
            { value: 'medium', label: 'Medium' },
            { value: 'semibold', label: 'Semibold' },
            { value: 'bold', label: 'Bold' },
          ]}
          onChange={(headingWeight) => onChange({ ...theme, headingWeight })}
        />
        <Choice
          label="Section titles"
          value={theme.headingAlign}
          options={[
            { value: 'start', label: 'Left' },
            { value: 'center', label: 'Centered' },
          ]}
          onChange={(headingAlign) => onChange({ ...theme, headingAlign })}
        />
        <Choice
          label="Header"
          value={theme.header.layout}
          options={[
            { value: 'classic', label: 'Classic' },
            { value: 'centered', label: 'Centered' },
            { value: 'minimal', label: 'Minimal' },
            { value: 'bar', label: 'Slim bar' },
          ]}
          onChange={(layout) => onChange({ ...theme, header: { ...theme.header, layout } })}
        />
        <Choice
          label="Header color"
          value={theme.header.style}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'primary', label: 'Accent' },
            { value: 'dark', label: 'Dark' },
          ]}
          onChange={(style) => onChange({ ...theme, header: { ...theme.header, style } })}
        />
        <Choice
          label="Search in the header"
          value={theme.header.showSearch ? 'on' : 'off'}
          options={[
            { value: 'on', label: 'Show' },
            { value: 'off', label: 'Hide' },
          ]}
          onChange={(v) =>
            onChange({ ...theme, header: { ...theme.header, showSearch: v === 'on' } })
          }
        />
        <Choice
          label="Product cards"
          value={theme.productCard.style}
          options={[
            { value: 'minimal', label: 'Minimal' },
            { value: 'bordered', label: 'Bordered' },
            { value: 'elevated', label: 'Shadow' },
          ]}
          onChange={(style) => onChange({ ...theme, productCard: { ...theme.productCard, style } })}
        />
        <Choice
          label="Product photos"
          value={theme.productCard.imageAspect}
          options={[
            { value: 'square', label: 'Square' },
            { value: 'portrait', label: 'Portrait' },
            { value: 'landscape', label: 'Landscape' },
          ]}
          onChange={(imageAspect) =>
            onChange({ ...theme, productCard: { ...theme.productCard, imageAspect } })
          }
        />
        <Choice
          label="Footer"
          value={theme.footer.style}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          onChange={(style) => onChange({ ...theme, footer: { ...theme.footer, style } })}
        />
        <Choice
          label="Footer layout"
          value={theme.footer.layout}
          options={[
            { value: 'columns', label: 'Columns' },
            { value: 'simple', label: 'Simple' },
          ]}
          onChange={(layout) => onChange({ ...theme, footer: { ...theme.footer, layout } })}
        />
      </Group>

      <Group title="Home page sections" index={3}>
        <SectionList
          sections={theme.sections}
          onChange={(sections) => onChange({ ...theme, sections })}
          storeId={storeId}
          storeName={storeName}
          language={language}
        />
      </Group>
    </div>
  );
}
