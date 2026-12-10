'use client';

import {
  getMessages,
  interpolate,
  MAX_HERO_SLIDES,
  type ThemeSection,
  type ThemeSectionOf,
} from '@multistore/shared';
import type { ApiSuccess, BannerResult } from '@multistore/shared';
import { ImagePlus, Loader2, X, WandSparkles } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import { TagInput } from '@/components/ui/TagInput';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { checkImageFile, uploadBrandingImage } from '@/lib/branding';
import { cn } from '@/lib/cn';
import { useBannerTools } from './BannerContext';

const inputClass =
  'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] duration-150 placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-3 focus:ring-violet-100 focus:outline-none';

/**
 * A text that replaces the section's translated default. Leaving it empty
 * brings the default back, which the placeholder shows.
 */
function OverrideText({
  label,
  value,
  placeholder,
  max,
  multiline = false,
  onChange,
}: {
  label: string;
  value: string | null;
  placeholder: string;
  max: number;
  multiline?: boolean;
  onChange: (value: string | null) => void;
}) {
  const id = useId();
  const props = {
    id,
    value: value ?? '',
    placeholder,
    maxLength: max,
    dir: 'auto' as const,
    className: cn(inputClass, multiline && 'resize-y leading-relaxed'),
    onChange: (e: { target: { value: string } }) =>
      onChange(e.target.value.trim() === '' ? null : e.target.value),
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-600">
        {label}
      </label>
      {multiline ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
    </div>
  );
}

function Options<T extends string | number>({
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
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-600">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={String(option.value)}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'h-7 min-w-8 cursor-pointer rounded-md border px-2 text-xs font-medium transition-colors duration-(--motion-duration)',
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

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ value: from + i, label: String(from + i) }));

type SectionImage = NonNullable<ThemeSectionOf<'hero'>['image']>;

/**
 * The banner pictures: the main one (uploaded or made by AI) and more
 * uploaded ones, which the banner shows in turn every 5 seconds.
 */
function HeroImages({
  storeId,
  section,
  onChange,
}: {
  storeId: string;
  section: ThemeSectionOf<'hero'>;
  /** `generated` is true for a picture made by AI, which suits the cover layout. */
  onChange: (images: SectionImage[], generated?: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const banner = useBannerTools();
  const images = [...(section.image ? [section.image] : []), ...section.slides];
  const room = MAX_HERO_SLIDES + 1 - images.length;

  async function generate() {
    setError(null);
    if (banner.tags.length === 0) return setError('Add at least one tag first.');
    setGenerating(true);
    try {
      const { data } = await api.post<ApiSuccess<BannerResult>>(
        `/api/stores/${encodeURIComponent(storeId)}/design/banner`,
        { tags: banner.tags },
      );
      // The new picture becomes the main one; uploaded ones stay after it.
      onChange([data.image, ...images.slice(1)], true);
    } catch (err) {
      setError(errorMessage(err, 'The picture could not be made. Please try again.'));
    } finally {
      setGenerating(false);
    }
  }

  async function upload(files: File[]) {
    setError(null);
    if (files.length > room) {
      setError(`You can add ${room} more ${room === 1 ? 'picture' : 'pictures'}.`);
      files = files.slice(0, room);
    }
    const problem = files.map(checkImageFile).find(Boolean);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const uploaded: SectionImage[] = [];
      for (const file of files) uploaded.push(await uploadBrandingImage(storeId, file));
      onChange([...images, ...uploaded]);
    } catch (err) {
      setError(errorMessage(err, 'The upload failed. Please try again.'));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-600">
        Pictures{images.length > 0 ? ` (${images.length}/${MAX_HERO_SLIDES + 1})` : ''}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        {images.length === 0 ? (
          <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
            <span className="px-1 text-center text-[10px] leading-tight text-slate-400">
              Product photos
            </span>
          </div>
        ) : (
          images.map((image, index) => (
            <div
              key={image.storageKey || image.url}
              className="group relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-50"
            >
              <img src={image.url} alt="" className="size-full object-cover" />
              <span className="absolute start-1 top-1 rounded bg-black/55 px-1 text-[10px] font-medium text-white">
                {index + 1}
              </span>
              <button
                type="button"
                aria-label={`Remove picture ${index + 1}`}
                onClick={() => onChange(images.filter((_, i) => i !== index))}
                className="absolute end-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full border-0 bg-white/90 text-slate-700 shadow hover:bg-white hover:text-red-600 [&>svg]:size-3"
              >
                <X />
              </button>
            </div>
          ))
        )}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length > 0) void upload(files);
          }}
        />
        {room > 0 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:border-slate-300 disabled:opacity-60 [&>svg]:size-3.5"
          >
            {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
            {images.length > 0 ? 'Add pictures' : 'Upload'}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-xs text-slate-500">
          {images.length > 1
            ? 'The banner changes picture every 5 seconds, in this order.'
            : `Upload up to ${MAX_HERO_SLIDES + 1} pictures: the banner changes picture every 5 seconds. Without one, it shows your product photos.`}
        </p>
      )}
      {banner.available ? (
        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <TagInput
            label="Make a picture with AI"
            value={banner.tags}
            onChange={banner.setTags}
            placeholder="clothes, streetwear..."
            hint="Words that describe your store. The picture has no text."
            disabled={generating}
          />
          <button
            type="button"
            disabled={generating || busy}
            onClick={() => void generate()}
            className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 self-start rounded-md border-0 bg-violet-600 px-3 text-xs font-medium text-white hover:bg-violet-700 disabled:opacity-60 [&>svg]:size-3.5"
          >
            {generating ? <Loader2 className="animate-spin" /> : <WandSparkles />}
            {generating ? 'Making the picture' : 'Generate picture'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** The settings of one home page section, shown under its row in the list. */
export function SectionEditor({
  section,
  storeId,
  storeName,
  language,
  onChange,
}: {
  section: ThemeSection;
  storeId: string;
  storeName: string;
  language: string;
  onChange: (section: ThemeSection) => void;
}) {
  const m = getMessages(language).home;
  let fields: ReactNode;

  switch (section.type) {
    case 'hero': {
      const set = (patch: Partial<ThemeSectionOf<'hero'>>) => onChange({ ...section, ...patch });
      fields = (
        <>
          <Options
            label="Layout"
            value={section.layout}
            options={[
              { value: 'split', label: 'Side by side' },
              { value: 'centered', label: 'Centered' },
              { value: 'fullBleed', label: 'Full width' },
              { value: 'cover', label: 'Photo behind text' },
            ]}
            onChange={(layout) => set({ layout })}
          />
          <Options
            label="Background"
            value={section.background}
            options={[
              { value: 'tinted', label: 'Brand color' },
              { value: 'light', label: 'Light' },
            ]}
            onChange={(background) => set({ background })}
          />
          <OverrideText
            label="Heading"
            value={section.heading}
            placeholder={interpolate(m.heroTitle, { store: storeName })}
            max={120}
            onChange={(heading) => set({ heading })}
          />
          <OverrideText
            label="Subheading"
            value={section.subheading}
            placeholder={m.heroSubtitle}
            max={240}
            multiline
            onChange={(subheading) => set({ subheading })}
          />
          <OverrideText
            label="Button"
            value={section.ctaLabel}
            placeholder={m.heroCta}
            max={40}
            onChange={(ctaLabel) => set({ ctaLabel })}
          />
          <Options
            label="Heading motion"
            value={section.marquee ? 'moving' : 'still'}
            options={[
              { value: 'still', label: 'Still' },
              { value: 'moving', label: 'Moving (right to left)' },
            ]}
            onChange={(value) => set({ marquee: value === 'moving' })}
          />
          <HeroImages
            storeId={storeId}
            section={section}
            onChange={(images, generated) =>
              set({
                image: images[0] ?? null,
                slides: images.slice(1),
                ...(generated ? { layout: 'cover' as const } : {}),
              })
            }
          />
        </>
      );
      break;
    }
    case 'featuredProducts': {
      const set = (patch: Partial<ThemeSectionOf<'featuredProducts'>>) =>
        onChange({ ...section, ...patch });
      fields = (
        <>
          <OverrideText
            label="Heading"
            value={section.heading}
            placeholder={m.featuredTitle}
            max={120}
            onChange={(heading) => set({ heading })}
          />
          <Options
            label="Products shown"
            value={section.limit}
            options={[4, 6, 8, 12].map((n) => ({ value: n, label: String(n) }))}
            onChange={(limit) => set({ limit })}
          />
          <Options
            label="Columns on large screens"
            value={section.columns}
            options={range(2, 4)}
            onChange={(columns) => set({ columns })}
          />
        </>
      );
      break;
    }
    case 'categories': {
      const set = (patch: Partial<ThemeSectionOf<'categories'>>) =>
        onChange({ ...section, ...patch });
      fields = (
        <>
          <OverrideText
            label="Heading"
            value={section.heading}
            placeholder={m.categoriesTitle}
            max={120}
            onChange={(heading) => set({ heading })}
          />
          <Options
            label="Style"
            value={section.layout}
            options={[
              { value: 'grid', label: 'Tiles' },
              { value: 'pills', label: 'Pills' },
            ]}
            onChange={(layout) => set({ layout })}
          />
          <Options
            label="Categories shown"
            value={section.limit}
            options={[3, 4, 6, 8, 12].map((n) => ({ value: n, label: String(n) }))}
            onChange={(limit) => set({ limit })}
          />
        </>
      );
      break;
    }
    case 'banner': {
      const set = (patch: Partial<ThemeSectionOf<'banner'>>) => onChange({ ...section, ...patch });
      fields = (
        <>
          <Options
            label="Style"
            value={section.style}
            options={[
              { value: 'solid', label: 'Solid' },
              { value: 'soft', label: 'Soft' },
              { value: 'outline', label: 'Outline' },
            ]}
            onChange={(style) => set({ style })}
          />
          <OverrideText
            label="Heading"
            value={section.heading}
            placeholder={m.bannerTitle}
            max={120}
            onChange={(heading) => set({ heading })}
          />
          <OverrideText
            label="Text"
            value={section.text}
            placeholder={m.bannerText}
            max={300}
            multiline
            onChange={(text) => set({ text })}
          />
          <OverrideText
            label="Button"
            value={section.ctaLabel}
            placeholder={m.bannerCta}
            max={40}
            onChange={(ctaLabel) => set({ ctaLabel })}
          />
        </>
      );
      break;
    }
    case 'features':
      fields = (
        <>
          <Options
            label="Style"
            value={section.style}
            options={[
              { value: 'plain', label: 'Plain' },
              { value: 'cards', label: 'Cards' },
            ]}
            onChange={(style) => onChange({ ...section, style })}
          />
          <p className="text-xs text-slate-500">
            Shows delivery, returns and secure payment, translated into the store&apos;s language.
          </p>
        </>
      );
      break;
    case 'richText': {
      const set = (patch: Partial<ThemeSectionOf<'richText'>>) =>
        onChange({ ...section, ...patch });
      fields = (
        <>
          <OverrideText
            label="Heading"
            value={section.heading}
            placeholder="Optional"
            max={120}
            onChange={(heading) => set({ heading })}
          />
          <div className="flex flex-col gap-1">
            <label htmlFor={`${section.id}-body`} className="text-xs font-medium text-slate-600">
              Text
            </label>
            <textarea
              id={`${section.id}-body`}
              rows={5}
              dir="auto"
              maxLength={4000}
              value={section.body}
              placeholder="Tell customers about your store, an offer or your story."
              onChange={(e) => set({ body: e.target.value })}
              className={cn(inputClass, 'resize-y leading-relaxed')}
            />
          </div>
          <Options
            label="Alignment"
            value={section.align}
            options={[
              { value: 'start', label: 'Start' },
              { value: 'center', label: 'Center' },
            ]}
            onChange={(align) => set({ align })}
          />
          {!section.heading && !section.body.trim() ? (
            <p className="text-xs text-amber-700">An empty text block is not shown.</p>
          ) : null}
        </>
      );
      break;
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-3 pt-3 pb-3.5">
      {fields}
      {section.type !== 'richText' && section.type !== 'features' ? (
        <p className="text-xs text-slate-400">Empty texts use the translated default shown.</p>
      ) : null}
    </div>
  );
}
