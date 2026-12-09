import { Eye } from 'lucide-react';

/**
 * Shown above the storefront while the owner previews an unpublished design.
 * Only someone holding a preview link sees it, so it uses the admin's
 * language and colors rather than the store's.
 */
export function PreviewBar({ exitHref }: { exitHref: string }) {
  return (
    <div
      dir="ltr"
      lang="en"
      className="flex items-center justify-center gap-3 bg-violet-950 px-4 py-2 text-xs text-violet-100"
    >
      <Eye className="size-3.5 shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold text-white">Draft preview.</strong> Customers still see the
        published design.
      </span>
      {/* A plain link: the proxy needs a real request to clear the cookie. */}
      <a href={exitHref} className="font-medium text-white underline underline-offset-2">
        Exit preview
      </a>
    </div>
  );
}
