import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Product image or a neutral placeholder. Uploads are served same-origin from /uploads. */
export function ProductThumb({
  url,
  alt,
  className,
}: {
  url?: string | null;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-slate-300',
        className,
      )}
    >
      {url ? (
        // Plain img: images come from our own upload storage and are already sized.
        <img src={url} alt={alt} loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageIcon className="size-1/2" aria-hidden />
      )}
    </div>
  );
}
