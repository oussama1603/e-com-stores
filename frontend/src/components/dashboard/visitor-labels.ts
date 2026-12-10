/** Readable names for what the visitor analytics store as keys and paths. */

const SOURCES: Record<string, string> = {
  direct: 'Direct',
  google: 'Google',
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  x: 'X (Twitter)',
  whatsapp: 'WhatsApp',
  snapchat: 'Snapchat',
  bing: 'Bing',
};

export const sourceLabel = (key: string) => SOURCES[key] ?? key;

const DEVICES: Record<string, string> = { mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer' };

export const deviceLabel = (key: string) => DEVICES[key] ?? key;

const PAGES: Record<string, string> = {
  '/': 'Home',
  '/products': 'Shop',
  '/cart': 'Cart',
  '/checkout': 'Checkout',
  '/contact': 'Contact',
  '/orders': 'Order confirmation',
};

/** "Basic T-shirt" for a product page, "Home" for "/", the path otherwise. */
export function pageLabel(page: { path: string; name: string | null }): string {
  if (page.name) return page.name;
  if (PAGES[page.path]) return PAGES[page.path]!;
  const footer = /^\/pages\/([^/]+)$/.exec(page.path)?.[1];
  if (footer) return `Page: ${footer.replace(/-/g, ' ')}`;
  return page.path;
}
