'use client';

import { errorMessage } from '@/lib/api-error';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createDefaultTheme,
  createStoreSchema,
  createStoreBlueprint,
  getCurrency,
  getDefaultCurrency,
  getLanguage,
  slugify,
  SUPPORTED_LANGUAGES,
  usesWilayaDelivery,
  type ApiSuccess,
  type CreateStoreInput,
  type DesignCapabilities,
  type SheetCapabilities,
  type StoreDetail,
} from '@multistore/shared';
import {
  CreditCard,
  FileSpreadsheet,
  FileText,
  Globe2,
  LayoutTemplate,
  Palette,
  Store as StoreIcon,
  Truck,
  WandSparkles,
  Target,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { TagInput } from '@/components/ui/TagInput';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useToast } from '@/components/providers/ToastProvider';
import { Alert } from '@/components/ui/Alert';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { TextField } from '@/components/ui/TextField';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';
import { applyApiErrors } from '@/lib/form-errors';
import { setPendingSource } from '@/components/design/DesignStudio';
import { SourcePicker, sourceUnavailable } from '@/components/design/SourcePicker';
import { checkSource, EMPTY_SOURCE, type SourceDraft } from '@/lib/design-client';
import { WilayaPriceFileInput } from '@/components/checkout-settings/WilayaPriceFileInput';
import { SheetSetupSteps } from '@/components/order-sheets/SheetSetupSteps';
import { StorePreview } from './StorePreview';

const DEFAULT_THEME = createDefaultTheme();

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-0.5 text-sm text-slate-500">{description}</p>
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

function IncludedItem({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 [&>svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{title}</p>
        <p className="text-sm text-slate-500">{children}</p>
      </div>
    </li>
  );
}

function DesignOption({
  checked,
  onSelect,
  title,
  description,
  visual,
  disabled,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  description: string;
  visual: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-4 rounded-lg border p-3.5 transition-colors duration-(--motion-duration)',
        checked
          ? 'border-violet-500 bg-violet-50/60 ring-1 ring-violet-500'
          : 'border-slate-200 hover:border-slate-300',
        disabled && 'cursor-not-allowed opacity-60 hover:border-slate-200',
      )}
    >
      <input
        type="radio"
        name="design-choice"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
      />
      {visual}
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">{title}</span>
        <span className="block text-sm text-slate-500">{description}</span>
      </span>
    </label>
  );
}

export function CreateStoreForm({
  rootDomain,
  capabilities,
  sheets,
}: {
  rootDomain: string;
  capabilities: DesignCapabilities;
  sheets: SheetCapabilities;
}) {
  const router = useRouter();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const [useReference, setUseReference] = useState(false);
  const [useSheet, setUseSheet] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [makeBanner, setMakeBanner] = useState(capabilities.banner);
  const [bannerPending, setBannerPending] = useState(false);
  const [source, setSource] = useState<SourceDraft>(EMPTY_SOURCE);
  const [sourceError, setSourceError] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    trigger,
    control,
    formState: { errors, isSubmitting, isSubmitSuccessful, isSubmitted },
  } = useForm<CreateStoreInput>({
    resolver: zodResolver(createStoreSchema),
    defaultValues: { name: '', language: 'en', currency: getDefaultCurrency('en') },
  });

  const name = useWatch({ control, name: 'name' });
  const language = useWatch({ control, name: 'language' });
  const currency = useWatch({ control, name: 'currency' });
  const currencyChoices = getLanguage(language).currencies;
  const wilayaDelivery = usesWilayaDelivery(currency || getDefaultCurrency(language));

  // What the server will generate for this language, shown before submitting.
  const blueprint = useMemo(
    () => createStoreBlueprint(name.trim() || 'Store', language, currency),
    [name, language, currency],
  );
  const addressPreview = slugify(name, '') || 'your-store';
  const languageName = SUPPORTED_LANGUAGES.find((l) => l.code === language)?.name ?? 'English';

  // The reference is checked before the store is created, so mistakes show up front.
  const referenceCheck = useReference ? checkSource(source) : null;

  const submitStore = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const body = {
        ...values,
        wilayaRates: wilayaDelivery ? values.wilayaRates : undefined,
        orderSheetUrl: useSheet ? values.orderSheetUrl : undefined,
        tags,
      };
      const { data: store } = await api.post<ApiSuccess<StoreDetail>>('/api/stores', body);
      // The banner picture is made once the store exists; if it fails the store
      // keeps its default banner and the owner can try again in the Design tab.
      if (makeBanner && capabilities.banner && tags.length > 0) {
        setBannerPending(true);
        try {
          await api.post(`/api/stores/${store.id}/design/banner`, { tags, apply: true });
        } catch (err) {
          toast.info(
            'No banner picture yet',
            `Your store is ready. ${errorMessage(err, 'The picture could not be made.')} You can make it later from the Design tab.`,
          );
        }
      }
      if (referenceCheck) {
        // The store exists now with the default template; the AI design follows
        // on the Design tab, and a failed AI call cannot undo the store.
        setPendingSource(store.id, source);
        toast.success('Store created', 'Now designing it from your reference.');
        router.push(`/stores/${store.id}/design?generate=1`);
      } else {
        toast.success('Store created', `${store.name} is ready to sell.`);
        router.push(`/stores/${store.id}?created=1`);
      }
    } catch (error) {
      setFormError(
        applyApiErrors(error, setError, [
          'name',
          'language',
          'currency',
          'wilayaRates',
          'orderSheetUrl',
          'metaPixelId',
        ]),
      );
    }
  });

  // The reference is checked outside handleSubmit: an early return inside it
  // would count as a successful submit and keep the button locked.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (referenceCheck && 'error' in referenceCheck) {
      event.preventDefault();
      setSourceError(referenceCheck.error);
      void trigger();
      return;
    }
    void submitStore(event);
  }

  // Stays disabled after success while the next page loads, so the store is not created twice.
  const busy = isSubmitting || isSubmitSuccessful;

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
    >
      <div className="flex min-w-0 flex-col gap-6">
        {formError ? <Alert tone="error">{formError}</Alert> : null}

        <Section
          title="Store name"
          description="Shown in the storefront header, emails and invoices."
        >
          <TextField
            label="Name"
            placeholder="e.g. Northwind Outfitters"
            icon={<StoreIcon />}
            autoFocus
            autoComplete="off"
            dir="auto"
            maxLength={60}
            error={errors.name?.message}
            {...register('name')}
          />
          <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-slate-50 px-3.5 py-3">
            <Globe2 className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
            <div className="min-w-0 text-sm">
              <p className="text-slate-500">Storefront address</p>
              <p className="truncate font-medium text-slate-900" dir="ltr">
                {addressPreview}.{rootDomain}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Made from the name. If it is already taken, a short code is added.
              </p>
            </div>
          </div>
        </Section>

        <Section
          title="Storefront language"
          description="Every page of the storefront is written in this language."
        >
          <fieldset>
            <legend className="sr-only">Storefront language</legend>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {SUPPORTED_LANGUAGES.map((option) => {
                const checked = language === option.code;
                return (
                  <label
                    key={option.code}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors duration-150',
                      checked
                        ? 'border-violet-500 bg-violet-50/60 ring-1 ring-violet-500'
                        : 'border-slate-200 hover:border-slate-300',
                    )}
                  >
                    <input
                      type="radio"
                      value={option.code}
                      className="mt-1 size-4 accent-violet-600"
                      {...register('language', {
                        // Each language has its own currencies: start from its default.
                        onChange: (e: { target: { value: string } }) =>
                          setValue('currency', getDefaultCurrency(e.target.value)),
                      })}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span
                          className="text-sm font-medium text-slate-900"
                          dir={option.dir}
                          lang={option.code}
                        >
                          {option.nativeName}
                        </span>
                        {option.dir === 'rtl' ? (
                          <span className="rounded border border-slate-200 bg-white px-1.5 text-[11px] font-medium text-slate-500">
                            RTL
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {option.name},{' '}
                        {option.currencies.length > 1
                          ? `${option.currencies.length} currencies`
                          : `prices in ${option.currencies[0]}`}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          {errors.language?.message ? (
            <p className="mt-2 text-sm text-red-600">{errors.language.message}</p>
          ) : null}

          {currencyChoices.length > 1 ? (
            <div className="mt-5 flex flex-col gap-1.5 sm:max-w-sm">
              <label htmlFor="store-currency" className="text-sm font-medium text-slate-700">
                Currency
              </label>
              <Select
                id="store-currency"
                aria-invalid={errors.currency ? true : undefined}
                aria-describedby="store-currency-hint"
                {...register('currency')}
              >
                {currencyChoices.map((code) => (
                  <option key={code} value={code}>
                    {getCurrency(code)?.name ?? code} ({code})
                  </option>
                ))}
              </Select>
              {errors.currency?.message ? (
                <p className="text-sm text-red-600">{errors.currency.message}</p>
              ) : (
                <p id="store-currency-hint" className="text-sm text-slate-500">
                  Prices and shipping costs are shown in this currency.
                </p>
              )}
            </div>
          ) : null}
        </Section>

        {wilayaDelivery ? (
          <Section
            title="Delivery prices"
            description="Optional. Upload the price list of your delivery company, or skip it to start with standard prices: 500 DA stop desk and 900 DA home delivery in the north, 900 DA stop desk and 1,300 DA home delivery in the south. You can change any price later in Shipping & payments."
          >
            <WilayaPriceFileInput
              disabled={busy}
              error={errors.wilayaRates?.message}
              onChange={(rates) =>
                setValue('wilayaRates', rates ?? undefined, { shouldValidate: isSubmitted })
              }
            />
          </Section>
        ) : null}

        <Section
          title="Orders in Google Sheets"
          description="Optional. Every new order is added as a row to a Google Sheet you own."
        >
          <label
            className={cn(
              'flex items-start gap-3 text-sm',
              sheets.available ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="checkbox"
              checked={useSheet}
              disabled={!sheets.available || busy}
              onChange={(e) => setUseSheet(e.target.checked)}
              className="mt-0.5 size-4 accent-violet-600"
            />
            <span>
              <span className="block font-medium text-slate-900">
                Send my orders to a Google Sheet
              </span>
              <span className="block text-slate-500">
                {sheets.available
                  ? 'Order number, date, customer, phone, address, products with their SKU, and totals. You can also do this later in Settings.'
                  : 'Needs GOOGLE_SERVICE_ACCOUNT_KEY_FILE on the server. You can connect a sheet later in Settings.'}
              </span>
            </span>
          </label>
          {useSheet && sheets.serviceAccountEmail ? (
            <div className="enter-up mt-5 border-t border-slate-100 pt-5">
              <SheetSetupSteps email={sheets.serviceAccountEmail}>
                <TextField
                  label="Google Sheet link"
                  className="[&_label]:sr-only"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  dir="ltr"
                  icon={<FileSpreadsheet />}
                  error={errors.orderSheetUrl?.message}
                  {...register('orderSheetUrl', { shouldUnregister: true })}
                />
              </SheetSetupSteps>
              <p className="mt-3 text-xs text-slate-500">
                The link is checked when you create the store, so sharing mistakes show up right
                away.
              </p>
            </div>
          ) : null}
        </Section>

        <Section
          title="Banner picture"
          description="Describe your store in a few words and AI makes the picture for the top of your home page."
        >
          <div className="flex flex-col gap-4">
            <TagInput
              label="Tags"
              value={tags}
              onChange={setTags}
              placeholder="clothes, streetwear, summer..."
              hint="Press Enter after each word, up to 8. The picture has no text: your store name is shown on it."
              disabled={busy}
            />
            <label
              className={cn(
                'flex items-start gap-3 text-sm',
                capabilities.banner ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
              )}
            >
              <input
                type="checkbox"
                checked={makeBanner && capabilities.banner}
                disabled={!capabilities.banner || busy}
                onChange={(e) => setMakeBanner(e.target.checked)}
                className="mt-0.5 size-4 accent-violet-600"
              />
              <span>
                <span className="block font-medium text-slate-900">
                  Generate a banner picture from my tags
                </span>
                <span className="block text-slate-500">
                  {capabilities.banner
                    ? 'Takes about 10 seconds after the store is created. You can make a new one anytime in the Design tab.'
                    : 'Needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN on the server. Your tags are still saved.'}
                </span>
              </span>
            </label>
          </div>
        </Section>

        <Section
          title="Meta Pixel"
          description="Optional. Measures your Facebook and Instagram ads: page views, products viewed, add to cart, checkout and purchases."
        >
          <TextField
            label="Pixel ID"
            placeholder="123456789012345"
            inputMode="numeric"
            dir="ltr"
            icon={<Target />}
            hint="In Meta Events Manager, open Data sources and copy the ID shown under your pixel's name. You can also add it later in Settings."
            error={errors.metaPixelId?.message}
            {...register('metaPixelId')}
          />
        </Section>

        <Section title="Design" description="How the storefront looks when it opens.">
          <div role="radiogroup" aria-label="Design" className="flex flex-col gap-3">
            <DesignOption
              checked={!useReference}
              onSelect={() => setUseReference(false)}
              title="Purple and white template"
              description="A clean layout with a hero, categories, featured products and a banner."
              visual={
                <span className="flex shrink-0 overflow-hidden rounded-md border border-slate-200">
                  {[
                    DEFAULT_THEME.colors.primary,
                    DEFAULT_THEME.colors.primaryHover,
                    DEFAULT_THEME.colors.primarySoft,
                    DEFAULT_THEME.colors.background,
                  ].map((color) => (
                    <span key={color} className="h-9 w-5" style={{ background: color }} />
                  ))}
                </span>
              }
            />
            <DesignOption
              checked={useReference}
              onSelect={() => setUseReference(true)}
              disabled={!capabilities.ai}
              title="Design from a reference"
              description={
                capabilities.ai
                  ? 'Show the AI an image, a website or a Figma frame you like. Optional.'
                  : 'Needs GEMINI_API_KEY on the server. You can use it later from the Design tab.'
              }
              visual={
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-violet-100 text-violet-700">
                  <WandSparkles className="size-4.5" aria-hidden />
                </span>
              }
            />
          </div>
          {useReference ? (
            <div className="enter-up mt-5 border-t border-slate-100 pt-5">
              <SourcePicker
                value={source}
                onChange={(value) => {
                  setSource(value);
                  setSourceError(undefined);
                }}
                capabilities={capabilities}
                disabled={busy}
                error={sourceError}
              />
              <p className="mt-3 text-xs text-slate-500">
                The store is created first with the template above, so it works even if the AI is
                busy. The new design then opens as a draft for you to check and publish.
              </p>
            </div>
          ) : null}
        </Section>
      </div>

      <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Preview</h2>
          <StorePreview name={name} language={language} theme={DEFAULT_THEME} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Included in your store</h2>
          <ul className="flex flex-col gap-4">
            <IncludedItem icon={<LayoutTemplate />} title="Storefront pages">
              Home, product listing, product details, cart, checkout and order confirmation.
            </IncludedItem>
            {wilayaDelivery ? (
              <IncludedItem icon={<Truck />} title="Delivery per wilaya">
                Home delivery and stop desk prices from your file. You can change them later in
                Shipping &amp; payments.
              </IncludedItem>
            ) : (
              <IncludedItem icon={<Truck />} title="Shipping methods">
                Standard (
                {formatMoney(blueprint.shippingMethods[0]?.price ?? 0, blueprint.currency)}, 3 to 5
                days) and express (
                {formatMoney(blueprint.shippingMethods[1]?.price ?? 0, blueprint.currency)}, 1 to 2
                days). You can change prices later.
              </IncludedItem>
            )}
            <IncludedItem icon={<CreditCard />} title="Payments">
              Cash on delivery, ready from day one. Card payments can be turned on later.
            </IncludedItem>
            <IncludedItem icon={<FileText />} title="Footer pages">
              About, terms, privacy, and shipping and returns, written in {languageName} and ready
              to edit.
            </IncludedItem>
            <IncludedItem icon={<Palette />} title="Theme">
              Colors, fonts and home page sections you can adjust at any time.
            </IncludedItem>
          </ul>
        </section>
      </aside>

      <div className="sticky bottom-0 z-20 -mx-4 flex justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:col-span-2 lg:-mx-8 lg:px-8">
        <ButtonLink href="/stores" variant="outline">
          Cancel
        </ButtonLink>
        <Button
          type="submit"
          loading={busy}
          disabled={useReference && sourceUnavailable(source, capabilities)}
        >
          {bannerPending
            ? 'Making your banner picture'
            : busy
              ? 'Creating your store'
              : 'Create store'}
        </Button>
      </div>
    </form>
  );
}
