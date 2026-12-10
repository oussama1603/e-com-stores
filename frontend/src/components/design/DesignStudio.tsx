'use client';

import { BannerContext } from './BannerContext';
import {
  DESIGN_ERROR_CODES,
  type ApiSuccess,
  type DesignState,
  type StoreTheme,
} from '@multistore/shared';
import {
  ExternalLink,
  Monitor,
  Palette,
  RotateCcw,
  Smartphone,
  Upload,
  WandSparkles,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { api } from '@/lib/api-client';
import { ApiError, errorMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { checkSource, EMPTY_SOURCE, generateDesign, type SourceDraft } from '@/lib/design-client';
import { stagger } from '@/lib/motion';
import { GeneratingState } from './GeneratingState';
import { SourcePicker, sourceUnavailable } from './SourcePicker';
import { ThemeAdjustments } from './ThemeAdjustments';

function Card({
  title,
  description,
  icon,
  index,
  children,
}: {
  title: string;
  description?: string;
  icon: ReactNode;
  index: number;
  children: ReactNode;
}) {
  return (
    <section
      style={stagger(index)}
      className="enter-up rounded-xl border border-slate-200 bg-white shadow-card"
    >
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 [&>svg]:size-4">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
        </div>
      </div>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

/** The storefront in an iframe; with a token it shows the draft. */
function Preview({
  slug,
  token,
  version,
  summary,
}: {
  slug: string;
  token: string | null;
  version: number;
  summary: string | null;
}) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const src = token
    ? `/store/${encodeURIComponent(slug)}?preview=${encodeURIComponent(token)}`
    : `/store/${encodeURIComponent(slug)}?preview=off`;

  // Every new version reloads the frame; show the skeleton until it has painted.
  const frameKey = `${src}#${version}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== frameKey;

  return (
    <section
      style={stagger(1)}
      className="enter-up flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">
            {token ? 'Draft preview' : 'Live storefront'}
          </p>
          <p className="truncate text-xs text-slate-500">
            {token
              ? (summary ?? 'Not published yet. Customers still see the live design.')
              : 'This is what customers see now.'}
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Preview size"
          className="flex gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              ['desktop', 'Desktop', <Monitor key="d" />],
              ['mobile', 'Phone', <Smartphone key="m" />],
            ] as const
          ).map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={device === value}
              aria-label={label}
              title={label}
              onClick={() => setDevice(value)}
              className={cn(
                'flex size-7 cursor-pointer items-center justify-center rounded-md border-0 transition-colors duration-(--motion-duration) [&>svg]:size-4',
                device === value
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'bg-transparent text-slate-500',
              )}
            >
              {icon}
            </button>
          ))}
        </div>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50 hover:no-underline"
        >
          Open
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
      <div className="relative flex justify-center bg-slate-100 p-3 sm:p-4">
        <div
          className={cn(
            'relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-[max-width] duration-(--motion-duration) ease-(--motion-ease)',
            device === 'mobile' ? 'max-w-[390px]' : 'max-w-full',
          )}
        >
          {loading ? (
            <div className="absolute inset-0 z-10 flex flex-col gap-4 bg-white p-6" aria-hidden>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-52 w-full" />
              <div className="grid grid-cols-3 gap-3">
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
              </div>
            </div>
          ) : null}
          <iframe
            key={`${src}#${String(version)}`}
            src={src}
            title={token ? 'Draft design preview' : 'Live storefront preview'}
            onLoad={() => setLoadedKey(frameKey)}
            className="block h-[720px] w-full border-0"
          />
        </div>
      </div>
    </section>
  );
}

function isBusy(error: unknown) {
  return error instanceof ApiError && error.code === DESIGN_ERROR_CODES.busy;
}

export function DesignStudio({
  storeId,
  slug,
  storeName,
  language,
  initial,
  autoGenerate = false,
}: {
  storeId: string;
  slug: string;
  storeName: string;
  language: string;
  initial: DesignState;
  /** Set when coming from Create Store with a design source still to read. */
  autoGenerate?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const base = `/api/stores/${encodeURIComponent(storeId)}/design`;
  const caps = initial.capabilities;
  const [tags, setTags] = useState<string[]>(initial.tags);
  const bannerTools = useMemo(
    () => ({ available: caps.banner, tags, setTags }),
    [caps.banner, tags],
  );

  const [draft, setDraft] = useState<StoreTheme | null>(initial.draft);
  const [token, setToken] = useState<string | null>(initial.previewToken);
  const [summary, setSummary] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const [source, setSource] = useState<SourceDraft>(EMPTY_SOURCE);
  const [sourceError, setSourceError] = useState<string>();
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<unknown>(null);

  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [publishing, setPublishing] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoStarted = useRef(false);

  async function generate(from: SourceDraft = source) {
    const checked = checkSource(from);
    if ('error' in checked) {
      setSourceError(checked.error);
      return;
    }
    setSourceError(undefined);
    setGenerateError(null);
    setGenerating(true);
    try {
      const result = await generateDesign(storeId, checked.source);
      setDraft(result.draft);
      setToken(result.previewToken);
      setSummary(result.summary || null);
      setVersion((v) => v + 1);
      toast.success('New design ready', 'Check the preview, then publish it when you like it.');
    } catch (error) {
      setGenerateError(error);
    } finally {
      setGenerating(false);
    }
  }

  // Create Store hands over the source through sessionStorage (a File cannot go in a URL).
  useEffect(() => {
    if (!autoGenerate || autoStarted.current) return;
    autoStarted.current = true;
    const pending = takePendingSource(storeId);
    if (pending) {
      // sessionStorage is only readable in the browser, so this runs after the page loads.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSource(pending);
      void generate(pending);
    }
    router.replace(`/stores/${storeId}/design`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on arrival
  }, []);

  function adjust(next: StoreTheme) {
    setDraft(next);
    setSaving('saving');
    // Saves 600ms after the last change, then reloads the preview once.
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api
        .put<ApiSuccess<DesignState>>(`${base}/draft`, next)
        .then(({ data }) => {
          setToken(data.previewToken);
          setVersion((v) => v + 1);
          setSaving('saved');
        })
        .catch(() => setSaving('error'));
    }, 600);
  }
  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  async function startManualDraft() {
    try {
      const { data } = await api.put<ApiSuccess<DesignState>>(`${base}/draft`, initial.theme);
      setDraft(data.draft);
      setToken(data.previewToken);
      setSummary(null);
      setVersion((v) => v + 1);
    } catch (error) {
      toast.error('Could not start a draft', errorMessage(error));
    }
  }

  async function publish() {
    if (saving === 'saving') return;
    setPublishing(true);
    try {
      await api.post(`${base}/draft/publish`);
      setDraft(null);
      setToken(null);
      setSummary(null);
      setVersion((v) => v + 1);
      toast.success('Design published', 'Customers now see the new look.');
      router.refresh();
    } catch (error) {
      toast.error('Could not publish', errorMessage(error));
    } finally {
      setPublishing(false);
    }
  }

  async function discard() {
    await api.delete(`${base}/draft`);
    setDraft(null);
    setToken(null);
    setSummary(null);
    setVersion((v) => v + 1);
    toast.success('Draft discarded', 'The live design did not change.');
  }

  const unavailable = sourceUnavailable(source, caps);

  return (
    <BannerContext.Provider value={bannerTools}>
      <div className="flex flex-col gap-6">
        <div className="grid gap-6 xl:grid-cols-[400px_minmax(0,1fr)] xl:items-start">
          <div className="flex min-w-0 flex-col gap-6">
            <Card
              index={0}
              icon={<WandSparkles />}
              title={draft ? 'Generate again' : 'Design from a reference'}
              description="Show the AI a design you like. It picks colors, fonts and a layout for your store."
            >
              {!caps.ai ? (
                <Alert tone="info" title="AI design is not set up">
                  Add a GEMINI_API_KEY to the server&apos;s environment to use it. Your store works
                  with its current design in the meantime, and you can still adjust it by hand.
                </Alert>
              ) : generating ? (
                <GeneratingState kind={source.kind} />
              ) : (
                <div className="flex flex-col gap-4">
                  {generateError ? (
                    isBusy(generateError) ? (
                      <Alert tone="warning" title="AI design is busy, try again in a minute">
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            icon={<RotateCcw className="size-3.5" />}
                            onClick={() => void generate()}
                          >
                            Try again
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setGenerateError(null)}>
                            Keep the current design
                          </Button>
                        </div>
                      </Alert>
                    ) : (
                      <Alert tone="error">{errorMessage(generateError)}</Alert>
                    )
                  ) : null}
                  <SourcePicker
                    value={source}
                    onChange={(value) => {
                      setSource(value);
                      setSourceError(undefined);
                    }}
                    capabilities={caps}
                    error={sourceError}
                  />
                  <Button
                    icon={<WandSparkles className="size-4" />}
                    disabled={unavailable}
                    onClick={() => void generate()}
                  >
                    {draft ? 'Generate a new draft' : 'Generate design'}
                  </Button>
                </div>
              )}
            </Card>

            {draft ? (
              <Card
                index={2}
                icon={<Palette />}
                title="Adjust the draft"
                description="Changes are saved to the draft and shown in the preview."
              >
                <ThemeAdjustments
                  theme={draft}
                  onChange={adjust}
                  storeId={storeId}
                  storeName={storeName}
                  language={language}
                />
              </Card>
            ) : (
              <Card
                index={2}
                icon={<Palette />}
                title="Adjust by hand"
                description="Make a draft of the live design to change colors, fonts, sections, texts and images."
              >
                <Button
                  variant="outline"
                  disabled={generating}
                  onClick={() => void startManualDraft()}
                >
                  Start a draft
                </Button>
              </Card>
            )}
          </div>

          <div className="min-w-0 xl:sticky xl:top-24">
            <Preview slug={slug} token={token} version={version} summary={summary} />
          </div>
        </div>

        {draft ? (
          <div className="enter-up sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            <p className="me-auto text-sm text-slate-500" aria-live="polite">
              {saving === 'saving'
                ? 'Saving the draft'
                : saving === 'error'
                  ? 'The last change could not be saved. Try again.'
                  : 'Draft saved. Customers still see the live design.'}
            </p>
            <Button variant="outline" onClick={() => setConfirmDiscard(true)} disabled={publishing}>
              Discard draft
            </Button>
            <Button
              icon={<Upload className="size-4" />}
              loading={publishing}
              disabled={saving === 'saving'}
              onClick={() => void publish()}
            >
              Publish design
            </Button>
          </div>
        ) : null}

        <ConfirmDialog
          show={confirmDiscard}
          onHide={() => setConfirmDiscard(false)}
          title="Discard this draft?"
          confirmLabel="Discard draft"
          onConfirm={discard}
        >
          The draft and its changes are deleted. The live design stays as it is.
        </ConfirmDialog>
      </div>
    </BannerContext.Provider>
  );
}

/* Hand-over from Create Store */

const PENDING_KEY = (storeId: string) => `ms-design-source:${storeId}`;
const pendingFiles = new Map<string, File>();

/** Keeps the source chosen in Create Store until the Design tab opens. */
export function setPendingSource(storeId: string, source: SourceDraft) {
  // A File cannot be serialized; it stays in memory, which survives client-side navigation.
  if (source.file) pendingFiles.set(storeId, source.file);
  sessionStorage.setItem(
    PENDING_KEY(storeId),
    JSON.stringify({ kind: source.kind, url: source.url, figmaUrl: source.figmaUrl }),
  );
}

function takePendingSource(storeId: string): SourceDraft | null {
  const raw = sessionStorage.getItem(PENDING_KEY(storeId));
  sessionStorage.removeItem(PENDING_KEY(storeId));
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Omit<SourceDraft, 'file'>;
    const file = pendingFiles.get(storeId) ?? null;
    pendingFiles.delete(storeId);
    return { ...EMPTY_SOURCE, ...saved, file };
  } catch {
    return null;
  }
}
