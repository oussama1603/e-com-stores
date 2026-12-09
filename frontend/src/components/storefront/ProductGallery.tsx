'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { cn } from '@/lib/cn';
import { ProductImage } from './ProductCard';

/**
 * Product photos: the main image crossfades when another is chosen and
 * zooms towards the cursor on hover. Arrow keys and the side buttons move
 * between photos.
 */
export function ProductGallery({ images, name }: { images: { url: string }[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const current = images[active] ?? images[0];
  const many = images.length > 1;

  const go = (delta: number) => setActive((i) => (i + delta + images.length) % images.length);

  const onMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setZoom({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!many) return;
    if (event.key === 'ArrowRight') go(document.dir === 'rtl' ? -1 : 1);
    if (event.key === 'ArrowLeft') go(document.dir === 'rtl' ? 1 : -1);
  };

  const arrow =
    'absolute top-1/2 z-10 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-(--sf-surface)/90 text-(--sf-text) opacity-0 shadow-lg backdrop-blur transition-all duration-300 group-hover:opacity-100 focus-visible:opacity-100 hover:scale-110 hover:text-(--sf-primary)';

  return (
    <div className="space-y-4">
      <div
        className="group relative overflow-hidden rounded-[calc(var(--sf-radius)*1.5)] bg-(--sf-primary-soft) shadow-[0_30px_60px_-34px_rgb(15_23_42/0.45)]"
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(null)}
        onKeyDown={onKey}
        tabIndex={many ? 0 : undefined}
        aria-roledescription={many ? 'carousel' : undefined}
        aria-label={many ? `${name} ${active + 1} / ${images.length}` : undefined}
      >
        <div key={active} className="fade-swap">
          <ProductImage
            url={current?.url}
            alt={name}
            className={cn(
              'aspect-square w-full transition-transform duration-300 ease-out',
              current && zoom && 'scale-[1.8] cursor-zoom-in',
            )}
            style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        </div>
        {many && (
          <>
            <button
              type="button"
              aria-label="Previous"
              onClick={() => go(-1)}
              className={cn(arrow, 'start-3')}
            >
              <ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => go(1)}
              className={cn(arrow, 'end-3')}
            >
              <ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((image, index) => (
                <span
                  key={image.url}
                  aria-hidden
                  className={cn(
                    'h-1.5 rounded-full bg-(--sf-surface) shadow transition-all duration-300',
                    index === active ? 'w-6 opacity-100' : 'w-1.5 opacity-60',
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {many && (
        <div className="grid grid-cols-5 gap-3">
          {images.map((image, index) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`${name} ${index + 1}`}
              aria-current={index === active}
              className={cn(
                'cursor-pointer overflow-hidden rounded-(--sf-radius) border-2 bg-transparent p-0 transition-all duration-300',
                index === active
                  ? 'border-(--sf-primary) shadow-md'
                  : 'border-transparent opacity-70 hover:-translate-y-0.5 hover:opacity-100',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
