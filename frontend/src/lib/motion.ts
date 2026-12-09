import type { CSSProperties } from 'react';

/*
 * Motion system. Durations, easing and keyframes live in app/globals.css:
 * 300ms with cubic-bezier(0.16, 1, 0.3, 1), transform and opacity only, and
 * nothing at all for visitors who ask for reduced motion.
 */

/** Fades and lifts an element in when it mounts. Combine with stagger(). */
export const enterUp = 'enter-up';

/**
 * Position of an element among its siblings: each one starts 40ms after the
 * previous. Long lists stop adding delay after 12 items.
 */
export function stagger(index: number): CSSProperties {
  return { '--i': index } as CSSProperties;
}
