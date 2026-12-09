import { cn } from '@/lib/cn';

/** Placeholder block shown while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-shimmer rounded-md bg-slate-200/70',
        'bg-[linear-gradient(90deg,transparent_0%,rgb(255_255_255/0.6)_50%,transparent_100%)] bg-[length:400px_100%] bg-no-repeat',
        className,
      )}
    />
  );
}
