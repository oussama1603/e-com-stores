import { Suspense } from 'react';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/storefront/CartProvider';
import { ClosedStore } from '@/components/storefront/ClosedStore';
import { storefrontFontVariables } from '@/components/storefront/fonts';
import { MetaPixel } from '@/components/storefront/MetaPixel';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { PreviewBar } from '@/components/storefront/PreviewBar';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import { StorefrontProvider } from '@/components/storefront/StorefrontProvider';
import { themeStyle } from '@/components/storefront/theme-style';
import { VisitTracker } from '@/components/storefront/VisitTracker';
import { PageTransition } from '@/components/ui/PageTransition';
import { cn } from '@/lib/cn';
import { storePublicUrl } from '@/lib/storefront';
import { getStorefront } from '@/lib/storefront-api';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { store, messages } = await getStorefront((await params).slug);
  return {
    // Relative canonical and image URLs resolve against the store's preferred address.
    metadataBase: new URL(storePublicUrl(store)),
    title: { absolute: store.name, template: `%s | ${store.name}` },
    description: messages.home.heroSubtitle,
    openGraph: {
      type: 'website',
      siteName: store.name,
      locale: store.language,
      ...(store.logoUrl ? { images: [{ url: store.logoUrl, alt: store.name }] } : {}),
    },
  };
}

export default async function StorefrontLayout({
  params,
  children,
}: Params & { children: ReactNode }) {
  const sf = await getStorefront((await params).slug);
  const { store, messages, basePath, address } = sf;

  return (
    <div
      lang={store.language}
      dir={store.language === 'ar' ? 'rtl' : 'ltr'}
      style={themeStyle(store.theme)}
      className={cn(
        storefrontFontVariables,
        'sf-root flex min-h-screen flex-col bg-(--sf-bg) font-(family-name:--sf-font-body) text-(--sf-text)',
      )}
    >
      {store.preview ? <PreviewBar exitHref={`/store/${store.slug}?preview=off`} /> : null}
      <StorefrontProvider store={store} messages={messages} basePath={basePath} address={address}>
        {store.status === 'INACTIVE' ? (
          <ClosedStore store={store} messages={messages} />
        ) : (
          <CartProvider storeId={store.id}>
            <a
              href="#store-content"
              className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-(--sf-radius) focus:bg-(--sf-surface) focus:px-4 focus:py-2"
            >
              {messages.common.skipToContent}
            </a>
            <StoreHeader />
            <main id="store-content" className="flex-1">
              <PageTransition kind="store">{children}</PageTransition>
            </main>
            <StoreFooter sf={sf} />
            <Suspense fallback={null}>
              <MetaPixel />
            </Suspense>
            <VisitTracker />
          </CartProvider>
        )}
      </StorefrontProvider>
    </div>
  );
}
