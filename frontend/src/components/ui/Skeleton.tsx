import { cn } from '@/lib/cn';

/**
 * Placeholder block shown while content loads. The shine is a gradient that
 * moves with transform, so it stays on the GPU; it is still for visitors who
 * ask for reduced motion.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('relative overflow-hidden rounded-md bg-slate-200/70', className)}
    >
      <span className="absolute inset-0 -translate-x-full bg-[linear-gradient(90deg,transparent_0%,rgb(255_255_255/0.6)_50%,transparent_100%)] motion-safe:animate-shimmer" />
    </div>
  );
}
