import { storePublicUrl } from '@/lib/storefront';
import { fetchSitemap, getStorefront } from '@/lib/storefront-api';
import { PAGE_URL_SLUGS } from '@/lib/storefront-format';

type Context = { params: Promise<{ slug: string }> };

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The store's sitemap, served at /sitemap.xml on its subdomain or custom domain
 * (and at /store/<slug>/sitemap.xml). Addresses use the store's preferred host.
 */
export async function GET(_request: Request, { params }: Context) {
  const { store } = await getStorefront((await params).slug);
  if (store.status === 'INACTIVE') return new Response('Not found', { status: 404 });

  const base = storePublicUrl(store);
  const map = await fetchSitemap(store);
  const urls: { loc: string; lastmod?: string }[] = [
    { loc: `${base}/`, lastmod: map.updatedAt },
    { loc: `${base}/products` },
    ...map.categories.map((c) => ({
      loc: `${base}/products?category=${encodeURIComponent(c.slug)}`,
    })),
    ...map.products.map((p) => ({
      loc: `${base}/products/${encodeURIComponent(p.slug)}`,
      lastmod: p.updatedAt,
    })),
    { loc: `${base}/contact` },
    ...Object.values(PAGE_URL_SLUGS).map((page) => ({ loc: `${base}/pages/${page}` })),
  ];

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
