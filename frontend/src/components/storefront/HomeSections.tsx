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
import { formatCardPrice, storeHref } from '@/lib/storefront-format';
import { HeroSlides } from './HeroSlides';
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

function SectionHeading({
  title,
  action,
  center = false,
}: {
  title: string;
  action?: React.ReactNode;
  center?: boolean;
}) {
  if (center) {
    return (
      <div className="reveal mb-10 flex flex-col items-center gap-3 text-center">
        <h2 className={cn(headingFont, 'text-3xl tracking-tight sm:text-5xl')}>{title}</h2>
        {action}
      </div>
    );
  }
  return (
    <div className="reveal mb-10 flex items-end justify-between gap-4">
      <div>
        <span aria-hidden className="mb-3 block h-1 w-10 rounded-full bg-(--sf-primary)" />
        <h2 className={cn(headingFont, 'text-2xl font-semibold tracking-tight sm:text-4xl')}>
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

/** Soft, slowly drifting shapes in the theme color behind a section. */
function Backdrop({ strong = false }: { strong?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <span
        className={cn(
          'drift absolute -top-24 -end-24 size-[26rem] rounded-full bg-(--sf-primary) blur-3xl',
          strong ? 'opacity-30' : 'opacity-[0.16]',
        )}
      />
      <span
        style={{ '--delay': '-6s' } as React.CSSProperties}
        className={cn(
          'drift absolute -bottom-32 -start-20 size-[22rem] rounded-full bg-(--sf-primary) blur-3xl',
          strong ? 'opacity-20' : 'opacity-10',
        )}
      />
      <span className="absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--sf-primary)_14%,transparent)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
    </div>
  );
}

/** Up to three of the store's products as floating cards, or the banner pictures. */
function Showcase({ imageUrls, data }: { imageUrls: string[]; data: HomeData }) {
  const { store } = data.sf;
  if (imageUrls.length > 0) {
    return (
      <div className="enter-up relative" style={stagger(3)}>
        <div className="float-y overflow-hidden rounded-[calc(var(--sf-radius)*2)] shadow-[0_40px_80px_-30px_rgb(15_23_42/0.45)] ring-1 ring-black/5">
          <HeroSlides urls={imageUrls} imgClassName="aspect-[4/3] w-full object-cover" />
        </div>
      </div>
    );
  }
  const picks = data.products.slice(0, 3);
  const slots = [
    { rot: '-4deg', delay: '0s', className: 'relative z-20 w-[62%]' },
    { rot: '7deg', delay: '-2s', className: 'absolute end-0 top-6 z-10 w-[44%]' },
    { rot: '-9deg', delay: '-4s', className: 'absolute start-0 bottom-2 z-10 w-[40%]' },
  ];
  return (
    <div
      className="enter-up relative mx-auto flex aspect-[5/4] w-full max-w-lg items-center justify-center"
      style={stagger(3)}
    >
      {(picks.length > 0 ? picks : [null, null, null]).map((product, index) => {
        const slot = slots[index]!;
        return (
          <div
            key={product?.id ?? index}
            style={{ '--rot': slot.rot, '--delay': slot.delay } as React.CSSProperties}
            className={cn(
              'float-y overflow-hidden rounded-(--sf-radius) bg-(--sf-surface) p-2 shadow-[0_30px_60px_-24px_rgb(15_23_42/0.35)] ring-1 ring-black/5',
              slot.className,
            )}
          >
            <ProductImage
              url={product?.images[0]?.url}
              alt={product?.name ?? store.name}
              className="aspect-square w-full rounded-[calc(var(--sf-radius)*0.75)]"
            />
            {product && index === 0 && (
              <div className="flex items-center justify-between gap-2 px-1.5 pt-2.5 pb-1">
                <span className="truncate text-sm font-medium">{product.name}</span>
                <span className="shrink-0 rounded-full bg-(--sf-primary-soft) px-2.5 py-0.5 text-xs font-semibold text-(--sf-primary)">
                  {formatCardPrice(product, store.currency, store.language)}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Hero({ section, data }: { section: ThemeSectionOf<'hero'>; data: HomeData }) {
  const { store, messages, basePath } = data.sf;
  const heading = section.heading ?? interpolate(messages.home.heroTitle, { store: store.name });
  const subheading = section.subheading ?? messages.home.heroSubtitle;
  const cta = (
    <Link href={storeHref(basePath, '/products')} className={sfButton({ size: 'lg' }, 'group')}>
      {section.ctaLabel ?? messages.home.heroCta}
      <ArrowRight
        className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
        aria-hidden
      />
    </Link>
  );
  // The owner's pictures, shown in turn; without any, a product photo.
  const imageUrls = [
    ...(section.image ? [section.image.url] : []),
    ...section.slides.map((s) => s.url),
  ];
  const productImage = data.products.find((p) => p.images[0])?.images[0]?.url;
  const pictures = imageUrls.length > 0 ? imageUrls : productImage ? [productImage] : [];
  const fallbackImage = pictures[0];
  // A moving heading scrolls from right to left; the copy is for the loop only.
  const title = section.marquee ? (
    <span
      className="sf-marquee"
      style={
        { '--marquee-duration': `${Math.max(12, heading.length * 0.5)}s` } as React.CSSProperties
      }
    >
      <span className="sf-marquee-track">
        <span>{heading}</span>
        <span aria-hidden>{heading}</span>
      </span>
    </span>
  ) : (
    heading
  );
  const trust = [
    { icon: Truck, label: messages.home.featureShippingTitle },
    { icon: RotateCcw, label: messages.home.featureReturnsTitle },
    { icon: ShieldCheck, label: messages.home.featureSecureTitle },
  ];

  const light = section.background === 'light';

  // Photo behind text: a wide photo fills the banner and the text sits on its
  // calm side, over a fade in the page color so it always reads. The photo is
  // mirrored in right-to-left languages, where the text sits on the right.
  if (section.layout === 'cover' && fallbackImage) {
    return (
      <section className="relative isolate flex min-h-[460px] items-center overflow-hidden bg-(--sf-surface) sm:min-h-[560px] lg:min-h-[min(680px,44vw)]">
        <HeroSlides
          urls={pictures}
          fill
          className="absolute inset-0 -z-20"
          imgClassName="object-cover object-[70%_center] rtl:-scale-x-100"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[color-mix(in_srgb,var(--sf-surface)_72%,transparent)] sm:bg-[linear-gradient(to_right,color-mix(in_srgb,var(--sf-surface)_94%,transparent)_0%,color-mix(in_srgb,var(--sf-surface)_75%,transparent)_38%,transparent_68%)] sm:rtl:bg-[linear-gradient(to_left,color-mix(in_srgb,var(--sf-surface)_94%,transparent)_0%,color-mix(in_srgb,var(--sf-surface)_75%,transparent)_38%,transparent_68%)]"
        />
        <div className={cn(container, 'w-full py-20 sm:py-24')}>
          <div
            className={cn(
              'text-center sm:text-start',
              // A moving heading runs across the whole banner; the rest keeps its width.
              !section.marquee && 'max-w-xl',
            )}
          >
            <h1
              style={stagger(0)}
              className={cn(
                headingFont,
                'enter-up text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl',
              )}
            >
              {title}
            </h1>
            <p
              style={stagger(2)}
              className="enter-up mt-5 max-w-xl text-lg text-(--sf-muted) sm:text-xl"
            >
              {subheading}
            </p>
            <div style={stagger(4)} className="enter-up mt-8">
              {cta}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Light and full width: big text on the page background, then a large product photo.
  if (section.layout === 'fullBleed' && light) {
    return (
      <section className="overflow-hidden bg-(--sf-surface)">
        <div className={cn(container, 'pt-20 pb-12 text-center sm:pt-28')}>
          <h1
            style={stagger(0)}
            className={cn(
              headingFont,
              'enter-up mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl',
            )}
          >
            {title}
          </h1>
          <p
            style={stagger(2)}
            className="enter-up mx-auto mt-5 max-w-xl text-lg text-(--sf-muted) sm:text-xl"
          >
            {subheading}
          </p>
          <div style={stagger(4)} className="enter-up mt-8">
            {cta}
          </div>
          {fallbackImage && (
            <div style={stagger(6)} className="enter-up mx-auto mt-12 w-full max-w-4xl">
              <HeroSlides
                urls={pictures}
                imgClassName="max-h-[520px] w-full rounded-(--sf-radius) object-contain"
              />
            </div>
          )}
        </div>
      </section>
    );
  }

  if (section.layout === 'fullBleed') {
    return (
      <section className="relative isolate overflow-hidden bg-(--sf-primary) text-(--sf-on-primary)">
        {fallbackImage && (
          <HeroSlides
            urls={pictures}
            fill
            className="absolute inset-0 -z-20 opacity-30"
            imgClassName="scale-105 object-cover"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-transparent to-black/25"
        />
        <div className={cn(container, 'py-28 text-center sm:py-40')}>
          <h1
            style={stagger(0)}
            className={cn(
              headingFont,
              'enter-up mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl',
            )}
          >
            {title}
          </h1>
          <p style={stagger(2)} className="enter-up mx-auto mt-6 max-w-xl text-lg opacity-90">
            {subheading}
          </p>
          <div style={stagger(4)} className="enter-up">
            <Link
              href={storeHref(basePath, '/products')}
              className={sfButton(
                { size: 'lg' },
                'mt-10 bg-(--sf-on-primary) text-(--sf-primary) hover:bg-(--sf-on-primary) hover:text-(--sf-primary-hover)',
              )}
            >
              {section.ctaLabel ?? messages.home.heroCta}
              <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // A cover banner with no picture yet looks like the centered one.
  if (section.layout === 'centered' || section.layout === 'cover') {
    return (
      <section
        className={cn(
          'relative isolate overflow-hidden',
          light ? 'bg-(--sf-surface)' : 'bg-(--sf-primary-soft)',
        )}
      >
        {!light && <Backdrop />}
        <div className={cn(container, 'py-24 text-center sm:py-32')}>
          <h1
            style={stagger(0)}
            className={cn(
              headingFont,
              'enter-up mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl',
            )}
          >
            {title}
          </h1>
          <p
            style={stagger(2)}
            className="enter-up mx-auto mt-6 max-w-xl text-lg text-(--sf-muted)"
          >
            {subheading}
          </p>
          <div style={stagger(4)} className="enter-up mt-10">
            {cta}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={cn(
        'relative isolate overflow-hidden',
        light ? 'bg-(--sf-surface)' : 'bg-(--sf-primary-soft)',
      )}
    >
      {!light && <Backdrop />}
      <div className={cn(container, 'grid items-center gap-14 py-16 md:grid-cols-2 lg:py-28')}>
        <div>
          <h1
            style={stagger(0)}
            className={cn(
              headingFont,
              'enter-up text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-6xl',
            )}
          >
            {title}
          </h1>
          <p style={stagger(2)} className="enter-up mt-6 max-w-lg text-lg text-(--sf-muted)">
            {subheading}
          </p>
          <div style={stagger(4)} className="enter-up mt-10">
            {cta}
          </div>
          <ul style={stagger(6)} className="enter-up mt-10 flex flex-wrap gap-x-6 gap-y-3">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm text-(--sf-muted)">
                <span className="flex size-7 items-center justify-center rounded-full bg-(--sf-surface) text-(--sf-primary) shadow-sm">
                  <Icon className="size-3.5" aria-hidden />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <Showcase imageUrls={imageUrls} data={data} />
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
          center={store.theme.headingAlign === 'center'}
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
                price={formatCardPrice(product, store.currency, store.language)}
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
        <SectionHeading
          center={store.theme.headingAlign === 'center'}
          title={section.heading ?? messages.home.categoriesTitle}
        />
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
                className="enter-up group relative isolate flex aspect-[4/3] items-end overflow-hidden rounded-(--sf-radius) bg-(--sf-primary-soft) p-4 no-underline transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:no-underline hover:shadow-[0_22px_44px_-20px_rgb(15_23_42/0.35)] sm:p-5"
              >
                {!category.imageUrl && (
                  <span aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
                    <span className="absolute -end-10 -top-10 size-40 rounded-full bg-(--sf-primary) opacity-15 transition-transform duration-500 group-hover:scale-125" />
                    <span
                      className={cn(
                        headingFont,
                        'absolute end-4 top-2 text-7xl font-bold text-(--sf-primary) opacity-20 transition-transform duration-500 group-hover:-translate-y-1 sm:text-8xl',
                      )}
                    >
                      {category.name.charAt(0)}
                    </span>
                  </span>
                )}
                {category.imageUrl && (
                  <img
                    src={category.imageUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-[1.08]"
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
            'reveal relative isolate flex flex-col items-start gap-6 overflow-hidden rounded-[calc(var(--sf-radius)*2)] px-6 py-12 sm:px-12 md:flex-row md:items-center md:justify-between',
            styles[section.style],
          )}
        >
          <span
            aria-hidden
            className={cn(
              'drift absolute -end-16 -top-20 -z-10 size-64 rounded-full blur-2xl',
              section.style === 'solid' ? 'bg-white/20' : 'bg-(--sf-primary) opacity-15',
            )}
          />
          <span
            aria-hidden
            style={{ '--delay': '-8s' } as React.CSSProperties}
            className={cn(
              'drift absolute -bottom-24 start-1/3 -z-10 size-56 rounded-full blur-2xl',
              section.style === 'solid' ? 'bg-black/10' : 'bg-(--sf-primary) opacity-10',
            )}
          />
          <div className="max-w-xl">
            <h2 className={cn(headingFont, 'text-2xl font-semibold tracking-tight sm:text-3xl')}>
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
              'reveal group flex gap-4',
              cards &&
                'rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface) p-6 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgb(15_23_42/0.25)]',
            )}
          >
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-(--sf-primary-soft) text-(--sf-primary) transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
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
