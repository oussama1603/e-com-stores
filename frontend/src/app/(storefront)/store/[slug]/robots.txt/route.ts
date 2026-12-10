import { storePublicUrl } from '@/lib/storefront';
import { getStorefront } from '@/lib/storefront-api';

type Context = { params: Promise<{ slug: string }> };

/** robots.txt of a store: everything but the cart, checkout and order pages, plus its sitemap. */
export async function GET(_request: Request, { params }: Context) {
  const { store } = await getStorefront((await params).slug);
  const lines =
    store.status === 'INACTIVE'
      ? ['User-agent: *', 'Disallow: /']
      : [
          'User-agent: *',
          'Disallow: /cart',
          'Disallow: /checkout',
          'Disallow: /orders/',
          '',
          `Sitemap: ${storePublicUrl(store)}/sitemap.xml`,
        ];
  return new Response(`${lines.join('\n')}\n`, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
