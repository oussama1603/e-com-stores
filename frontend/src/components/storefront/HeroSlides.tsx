'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

/** How long each banner picture stays before the next one fades in. */
const SLIDE_MS = 5000;

/**
 * The banner pictures, one after the other every 5 seconds with a crossfade.
 * With `fill`, every picture covers the wrapper (a photo behind text);
 * otherwise the first one sets the size and the others sit on top of it.
 */
export function HeroSlides({
  urls,
  className,
  imgClassName,
  fill = false,
}: {
  urls: string[];
  className?: string;
  imgClassName?: string;
  fill?: boolean;
}) {
  const [active, setActive] = useState(0);
  const many = urls.length > 1;

  useEffect(() => {
    if (!many) return;
    const timer = window.setInterval(() => {
      // Hidden tabs keep their picture, so nothing jumps when shoppers come back.
      if (document.visibilityState === 'visible') setActive((i) => (i + 1) % urls.length);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [many, urls.length]);

  return (
    <div className={cn('relative', className)}>
      {urls.map((url, index) => (
        <img
          key={`${index}-${url}`}
          src={url}
          alt=""
          aria-hidden={index !== active || undefined}
          fetchPriority={index === 0 ? 'high' : undefined}
          loading={index === 0 ? undefined : 'lazy'}
          className={cn(
            imgClassName,
            (fill || index > 0) && 'absolute inset-0 size-full',
            many && 'transition-opacity duration-1000 ease-in-out',
            index === active ? 'opacity-100' : 'opacity-0',
          )}
        />
      ))}
    </div>
  );
}
