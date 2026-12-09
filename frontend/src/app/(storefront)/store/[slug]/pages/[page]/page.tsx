import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { container, headingFont } from '@/components/storefront/ui';
import { cn } from '@/lib/cn';
import { fetchPage, getStorefront } from '@/lib/storefront-api';
import { pageKeyFromSlug } from '@/lib/storefront-format';

type Props = { params: Promise<{ slug: string; page: string }> };

async function load(params: Props['params']) {
  const { slug, page } = await params;
  const sf = await getStorefront(slug);
  const key = pageKeyFromSlug(page);
  if (!key) notFound();
  return { sf, key };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sf, key } = await load(params);
  const title = sf.store.pages.find((p) => p.key === key)?.title;
  return title ? { title } : {};
}

export default async function StorePage({ params }: Props) {
  const { sf, key } = await load(params);
  if (sf.store.status === 'INACTIVE') return null;
  const page = await fetchPage(sf.store, key);

  return (
    <article className={cn(container, 'max-w-3xl py-12 sm:py-16')}>
      <h1 className={cn(headingFont, 'text-3xl font-semibold tracking-tight')}>{page.title}</h1>
      <div className="mt-8 space-y-4 leading-relaxed text-(--sf-muted)">
        {page.body
          .split(/\n{2,}/)
          .filter((p) => p.trim())
          .map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
      </div>
    </article>
  );
}
