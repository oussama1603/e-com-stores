'use client';

import {
  createDefaultPages,
  getLanguage,
  STORE_PAGE_KEYS,
  storePagesSchema,
  type StoreDetail,
  type StorePageKey,
  type StorePages,
} from '@multistore/shared';
import { RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { SettingsCard } from '@/components/checkout-settings/SettingsCard';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';

const PAGE_LABELS: Record<StorePageKey, string> = {
  about: 'About us',
  terms: 'Terms of service',
  privacy: 'Privacy policy',
  shippingReturns: 'Shipping and returns',
};

const MAX_BODY = 20_000;

/** Title and text of the four footer pages, in the store's language. */
export function StorePagesCard({ store }: { store: StoreDetail }) {
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const [saved, setSaved] = useState<StorePages>(store.settings.pages);
  const [pages, setPages] = useState<StorePages>(store.settings.pages);
  const [active, setActive] = useState<StorePageKey>('about');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const page = pages[active];
  const dirty = JSON.stringify(pages) !== JSON.stringify(saved);
  const language = getLanguage(store.language);
  const defaults = createDefaultPages(store.language, store.name);
  const isDefault = page.title === defaults[active].title && page.body === defaults[active].body;
  const emptyTitle = STORE_PAGE_KEYS.find((key) => !pages[key].title.trim());

  function update(patch: Partial<StorePages[StorePageKey]>) {
    setPages((current) => ({ ...current, [active]: { ...current[active], ...patch } }));
  }

  async function save() {
    setError(null);
    const parsed = storePagesSchema.safeParse(pages);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the pages and try again.');
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/api/stores/${store.id}/settings`, { pages: parsed.data });
      setSaved(parsed.data);
      setPages(parsed.data);
      toast.success('Pages saved', 'Customers see the new text right away.');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      title="Footer pages"
      description={`The pages linked in the storefront footer, written in ${language.name}. Leave a blank line between paragraphs.`}
      footer={
        <>
          <Button variant="outline" disabled={!dirty || saving} onClick={() => setPages(saved)}>
            Discard changes
          </Button>
          <Button
            loading={saving}
            disabled={!dirty || Boolean(emptyTitle)}
            onClick={() => void save()}
          >
            Save pages
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {error ? <Alert tone="error">{error}</Alert> : null}
        {emptyTitle ? (
          <Alert tone="warning">&ldquo;{PAGE_LABELS[emptyTitle]}&rdquo; needs a title.</Alert>
        ) : null}

        <div
          role="tablist"
          aria-label="Footer pages"
          className="flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {STORE_PAGE_KEYS.map((key) => {
            const selected = key === active;
            const changed = JSON.stringify(pages[key]) !== JSON.stringify(saved[key]);
            return (
              <button
                key={key}
                type="button"
                role="tab"
                id={`${id}-tab-${key}`}
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                onClick={() => setActive(key)}
                className={cn(
                  'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border-0 px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                  selected
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'bg-transparent text-slate-500 hover:text-slate-800',
                )}
              >
                {PAGE_LABELS[key]}
                {changed ? (
                  <span className="size-1.5 rounded-full bg-violet-500" aria-label="(unsaved)" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${active}`}
          className="flex flex-col gap-4"
          dir={language.dir}
        >
          <TextField
            key={`title-${active}`}
            label="Title"
            value={page.title}
            maxLength={80}
            dir="auto"
            onChange={(e) => update({ title: e.target.value })}
            error={page.title.trim() ? undefined : 'Title is required'}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-body`} className="text-sm font-medium text-slate-700">
              Text
            </label>
            <textarea
              id={`${id}-body`}
              rows={12}
              dir="auto"
              value={page.body}
              maxLength={MAX_BODY}
              onChange={(e) => update({ body: e.target.value })}
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 focus:outline-none"
            />
            <div
              className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500"
              dir="ltr"
            >
              <Button
                variant="ghost"
                icon={<RotateCcw />}
                disabled={isDefault}
                onClick={() => update(defaults[active])}
              >
                Reset to default text
              </Button>
              <span>
                {page.body.length.toLocaleString('en')} / {MAX_BODY.toLocaleString('en')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}
