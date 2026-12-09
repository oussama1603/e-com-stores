'use client';

import {
  ensureReadableColors,
  mixColors,
  THEME_FONTS,
  type StoreTheme,
  type ThemeColors,
  type ThemeSection,
} from '@multistore/shared';
import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: 'primary', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Cards and header' },
  { key: 'text', label: 'Text' },
];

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
}: {
  sections: ThemeSection[];
  onChange: (sections: ThemeSection[]) => void;
}) {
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
            'flex items-center gap-2 rounded-lg border px-3 py-2 transition-[opacity,border-color] duration-(--motion-duration)',
            section.enabled
              ? 'border-slate-200 bg-white'
              : 'border-dashed border-slate-200 opacity-60',
          )}
        >
          <span className="min-w-0 flex-1 truncate text-sm text-slate-800">
            {SECTION_LABELS[section.type]}
          </span>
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
              label: section.enabled ? 'Hide section' : 'Show section',
              icon: section.enabled ? <Eye /> : <EyeOff />,
              // The home page needs at least one visible section.
              disabled: section.enabled && visible <= 1,
              run: () =>
                onChange(
                  sections.map((s) => (s.id === section.id ? { ...s, enabled: !s.enabled } : s)),
                ),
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
        </li>
      ))}
    </ul>
  );
}

/**
 * Quick manual changes to the draft design. The full theme editor (section
 * texts, images, every color) comes with the settings stage.
 */
export function ThemeAdjustments({
  theme,
  onChange,
}: {
  theme: StoreTheme;
  onChange: (theme: StoreTheme) => void;
}) {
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
        <p className="text-xs text-slate-500">
          Text colors are corrected automatically when they would be hard to read.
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
          label="Header"
          value={theme.header.layout}
          options={[
            { value: 'classic', label: 'Classic' },
            { value: 'centered', label: 'Centered' },
            { value: 'minimal', label: 'Minimal' },
          ]}
          onChange={(layout) => onChange({ ...theme, header: { ...theme.header, layout } })}
        />
        <Choice
          label="Header color"
          value={theme.header.style}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'primary', label: 'Accent' },
          ]}
          onChange={(style) => onChange({ ...theme, header: { ...theme.header, style } })}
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
          label="Footer"
          value={theme.footer.style}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          onChange={(style) => onChange({ ...theme, footer: { ...theme.footer, style } })}
        />
      </Group>

      <Group title="Home page sections" index={3}>
        <SectionList
          sections={theme.sections}
          onChange={(sections) => onChange({ ...theme, sections })}
        />
      </Group>
    </div>
  );
}
