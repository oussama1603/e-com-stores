'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ProductImage } from './ProductCard';

export function ProductGallery({ images, name }: { images: { url: string }[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="space-y-3">
      <ProductImage
        url={current?.url}
        alt={name}
        className="aspect-square w-full rounded-(--sf-radius) bg-(--sf-primary-soft)"
      />
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`${name} ${index + 1}`}
              aria-current={index === active}
              className={cn(
                'cursor-pointer overflow-hidden rounded-(--sf-radius) border-2 bg-transparent p-0',
                index === active
                  ? 'border-(--sf-primary)'
                  : 'border-transparent opacity-75 hover:opacity-100',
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
