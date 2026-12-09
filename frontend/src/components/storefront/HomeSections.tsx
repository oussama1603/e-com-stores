import {
  interpolate,
  pluralize,
  type StorefrontCategory,
  type StorefrontProduct,
  type ThemeSection,
  type ThemeSectionOf,
} from '@multistore/shared';
import { ArrowRight, PackageOpen, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { Storefront } from '@/lib/storefront-api';
import { stagger } from '@/lib/motion';
import { formatPrice, storeHref } from '@/lib/storefront-format';
import { ProductCard, ProductGrid, ProductImage } from './ProductCard';
import { container, headingFont, sectionY, sfButton } from './ui';

interface HomeData {
  sf: Storefront;
  categories: StorefrontCategory[];
  products: StorefrontProduct[];
}

/** Renders the home page sections in the order and style the theme defines. */
export function HomeSections(data: HomeData) {
  const sections = data.sf.store.theme.sections.filter((s) => s.enabled);
  return (
    <>
      {sections.map((section) => (
        <Section key={section.id} section={section} data={data} />
      ))}
    </>
  );
}

function Section({ section, data }: { section: ThemeSection; data: HomeData }) {
  switch (section.type) {
    case 'hero':
      return <Hero section={section} data={data} />;
    case 'featuredProducts':
      return <FeaturedProducts section={section} data={data} />;
    case 'categories':
      return <Categories section={section} data={data} />;
    case 'banner':
      return <Banner section={section} data={data} />;
    case 'features':
      return <Features section={section} data={data} />;
    case 'richText':
      return <RichText section={section} />;
  }
}

function SectionHeading({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <h2 className={cn(headingFont, 'text-2xl font-semibold tracking-tight sm:text-3xl')}>
        {title}
      </h2>
      {action}
    </div>
  );
}

function Hero({ section, data }: { section: ThemeSectionOf<'hero'>; data: HomeData }) {
  const { store, messages, basePath } = data.sf;
  const heading = section.heading ?? interpolate(messages.home.heroTitle, { store: store.name });
  const subheading = section.subheading ?? messages.home.heroSubtitle;
  const cta = (
    <Link href={storeHref(basePath, '/products')} className={sfButton({ size: 'lg' })}>
      {section.ctaLabel ?? messages.home.heroCta}
      <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
    </Link>
  );
  const imageUrl = section.image?.url ?? data.products.find((p) => p.images[0])?.images[0]?.url;

  if (section.layout === 'fullBleed') {
    return (
      <section className="relative isolate overflow-hidden bg-(--sf-primary) text-(--sf-on-primary)">
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            className="absolute inset-0 -z-10 size-full object-cover opacity-30"
          />
        )}
        <div className={cn(container, 'py-28 text-center sm:py-36')}>
          <h1
            className={cn(
              headingFont,
              'mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl',
            )}
          >
            {heading}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg opacity-90">{subheading}</p>
          <Link
            href={storeHref(basePath, '/products')}
            className={sfButton(
              { size: 'lg' },
              'mt-9 bg-(--sf-on-primary) text-(--sf-primary) hover:bg-(--sf-on-primary) hover:text-(--sf-primary-hover)',
            )}
          >
            {section.ctaLabel ?? messages.home.heroCta}
            <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
          </Link>
        </div>
      </section>
    );
  }

  if (section.layout === 'centered') {
    return (
      <section className="bg-(--sf-primary-soft)">
        <div className={cn(container, 'py-24 text-center sm:py-28')}>
          <h1
            className={cn(
              headingFont,
              'mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl',
            )}
          >
            {heading}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-(--sf-muted)">{subheading}</p>
          <div className="mt-9">{cta}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-(--sf-primary-soft)">
      <div className={cn(container, 'grid items-center gap-10 py-16 md:grid-cols-2 lg:py-24')}>
        <div>
          <h1 className={cn(headingFont, 'text-4xl font-bold tracking-tight sm:text-5xl')}>
            {heading}
          </h1>
          <p className="mt-5 max-w-lg text-lg text-(--sf-muted)">{subheading}</p>
          <div className="mt-9">{cta}</div>
        </div>
        <ProductImage
          url={imageUrl}
          alt=""
          className="aspect-[4/3] w-full rounded-(--sf-radius) bg-(--sf-surface)"
        />
      </div>
    </section>
  );
}

function FeaturedProducts({
  section,
  data,
}: {
  section: ThemeSectionOf<'featuredProducts'>;
  data: HomeData;
}) {
  const { store, messages, basePath } = data.sf;
  const products = data.products.slice(0, section.limit);

  return (
    <section className={sectionY}>
      <div className={container}>
        <SectionHeading
          title={section.heading ?? messages.home.featuredTitle}
          action={
            products.length > 0 && (
              <Link
                href={storeHref(basePath, '/products')}
                className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-(--sf-primary) no-underline hover:underline"
              >
                {messages.home.featuredCta}
                <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
              </Link>
            )
          }
        />
        {products.length === 0 ? (
          <div className="flex flex-col items-center rounded-(--sf-radius) border border-dashed border-(--sf-border) px-6 py-16 text-center">
            <PackageOpen className="size-10 text-(--sf-muted)" aria-hidden />
            <h3 className={cn(headingFont, 'mt-4 text-lg font-semibold')}>
              {messages.home.emptyTitle}
            </h3>
            <p className="mt-1 text-sm text-(--sf-muted)">{messages.home.emptyBody}</p>
          </div>
        ) : (
          <ProductGrid columns={section.columns}>
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                theme={store.theme}
                messages={messages}
                href={storeHref(basePath, `/products/${product.slug}`)}
                price={formatPrice(product.price, store.currency, store.language)}
              />
            ))}
          </ProductGrid>
        )}
      </div>
    </section>
  );
}

function Categories({ section, data }: { section: ThemeSectionOf<'categories'>; data: HomeData }) {
  const { store, messages, basePath } = data.sf;
  const categories = data.categories.slice(0, section.limit);
  if (categories.length === 0) return null;
  const link = (slug: string) => `${storeHref(basePath, '/products')}?category=${slug}`;

  return (
    <section className={sectionY}>
      <div className={container}>
        <SectionHeading title={section.heading ?? messages.home.categoriesTitle} />
        {section.layout === 'pills' ? (
          <div className="flex flex-wrap gap-3">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                href={link(category.slug)}
                style={stagger(index)}
                className="enter-up rounded-full border border-(--sf-border) bg-(--sf-surface) px-5 py-2.5 text-sm font-medium text-(--sf-text) no-underline hover:border-(--sf-primary) hover:text-(--sf-primary) hover:no-underline"
              >
                {category.name}
                <span className="ms-2 text-(--sf-muted)">{category.productCount}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                href={link(category.slug)}
                style={stagger(index)}
                className="enter-up group relative isolate flex aspect-[4/3] items-end overflow-hidden rounded-(--sf-radius) bg-(--sf-primary-soft) p-4 no-underline hover:no-underline sm:p-5"
              >
                {category.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={category.imageUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                )}
                {category.imageUrl && (
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 to-transparent"
                  />
                )}
                <span className={category.imageUrl ? 'text-white' : 'text-(--sf-text)'}>
                  <span className={cn(headingFont, 'block text-base font-semibold sm:text-lg')}>
                    {category.name}
                  </span>
                  <span className="text-xs opacity-80 sm:text-sm">
                    {pluralize(
                      store.language,
                      messages.catalog.productCount,
                      category.productCount,
                    )}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Banner({ section, data }: { section: ThemeSectionOf<'banner'>; data: HomeData }) {
  const { messages, basePath } = data.sf;
  const styles = {
    solid: 'bg-(--sf-primary) text-(--sf-on-primary)',
    soft: 'bg-(--sf-primary-soft) text-(--sf-text)',
    outline: 'border-2 border-(--sf-primary) bg-(--sf-surface) text-(--sf-text)',
  } as const;

  return (
    <section className={sectionY}>
      <div className={container}>
        <div
          className={cn(
            'flex flex-col items-start gap-6 rounded-(--sf-radius) px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between',
            styles[section.style],
          )}
        >
          <div className="max-w-xl">
            <h2 className={cn(headingFont, 'text-2xl font-semibold tracking-tight')}>
              {section.heading ?? messages.home.bannerTitle}
            </h2>
            <p className="mt-2 opacity-85">{section.text ?? messages.home.bannerText}</p>
          </div>
          <Link
            href={storeHref(basePath, '/products')}
            className={sfButton(
              { variant: section.style === 'solid' ? 'outline' : 'primary' },
              'shrink-0',
            )}
          >
            {section.ctaLabel ?? messages.home.bannerCta}
          </Link>
        </div>
      </div>
    </section>
  );
}

function Features({ section, data }: { section: ThemeSectionOf<'features'>; data: HomeData }) {
  const { messages, store } = data.sf;
  const items = [
    {
      icon: Truck,
      title: messages.home.featureShippingTitle,
      text: messages.home.featureShippingText,
    },
    {
      icon: RotateCcw,
      title: messages.home.featureReturnsTitle,
      text: messages.home.featureReturnsText,
    },
    {
      icon: ShieldCheck,
      title: messages.home.featureSecureTitle,
      // Card payment is not offered yet: do not promise it.
      text: store.payments.card
        ? messages.home.featureSecureText
        : messages.checkout.cashOnDeliveryHint,
    },
  ];
  const cards = section.style === 'cards';

  return (
    <section className={cn(sectionY, !cards && 'border-y border-(--sf-border) bg-(--sf-surface)')}>
      <div className={cn(container, 'grid gap-6 sm:grid-cols-3')}>
        {items.map(({ icon: Icon, title, text }, index) => (
          <div
            key={title}
            style={stagger(index)}
            className={cn(
              'enter-up flex gap-4',
              cards && 'rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface) p-6',
            )}
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-(--sf-primary-soft) text-(--sf-primary)">
              <Icon className="size-5" aria-hidden />
            </div>
            <div>
              <h3 className={cn(headingFont, 'font-semibold')}>{title}</h3>
              <p className="mt-1 text-sm text-(--sf-muted)">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function RichText({ section }: { section: ThemeSectionOf<'richText'> }) {
  if (!section.heading && !section.body) return null;
  return (
    <section className={sectionY}>
      <div
        className={cn(
          container,
          'max-w-3xl',
          section.align === 'center' ? 'text-center' : 'text-start',
        )}
      >
        {section.heading && (
          <h2 className={cn(headingFont, 'text-2xl font-semibold tracking-tight sm:text-3xl')}>
            {section.heading}
          </h2>
        )}
        {section.body && (
          <p className="mt-4 whitespace-pre-line text-(--sf-muted)">{section.body}</p>
        )}
      </div>
    </section>
  );
}
