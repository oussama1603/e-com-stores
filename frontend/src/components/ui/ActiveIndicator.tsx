'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Tracks the link marked aria-current="page" inside a container, so an
 * indicator can slide to it. Measures again when the container resizes.
 * The container must be position: relative.
 */
export function useActiveIndicator<T extends HTMLElement>(activeKey: string) {
  const containerRef = useRef<T>(null);
  const [box, setBox] = useState<Box | null>(null);
  // The first position is set without animation; later changes slide.
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const active = container.querySelector<HTMLElement>('[aria-current="page"]');
      setBox(
        active
          ? {
              x: active.offsetLeft,
              y: active.offsetTop,
              width: active.offsetWidth,
              height: active.offsetHeight,
            }
          : null,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeKey]);

  useEffect(() => {
    if (!box || animate) return;
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [box, animate]);

  return { containerRef, box, animate };
}

/**
 * The moving highlight. "pill" sits behind the active item; "underline" is
 * a 2px bar under it. Only transform changes when the active item changes,
 * so the slide runs on the GPU.
 */
export function ActiveIndicator({
  box,
  animate,
  variant,
  className,
}: {
  box: Box | null;
  animate: boolean;
  variant: 'pill' | 'underline';
  className?: string;
}) {
  if (!box) return null;
  const style: CSSProperties =
    variant === 'pill'
      ? {
          width: box.width,
          height: box.height,
          transform: `translate3d(${box.x}px, ${box.y}px, 0)`,
        }
      : {
          // A 1px-wide bar scaled to the tab's width.
          width: 1,
          transform: `translate3d(${box.x}px, 0, 0) scaleX(${box.width})`,
        };

  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        'pointer-events-none absolute start-0 top-0 origin-left will-change-transform',
        animate &&
          'motion-safe:transition-transform motion-safe:duration-(--motion-duration) motion-safe:ease-(--motion-ease)',
        variant === 'underline' && 'top-auto bottom-0 h-0.5',
        className,
      )}
    />
  );
}
