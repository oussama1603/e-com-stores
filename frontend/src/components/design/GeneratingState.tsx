'use client';

import type { DesignSourceKind } from '@multistore/shared';
import { WandSparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

const FIRST_STEP: Record<DesignSourceKind, string> = {
  image: 'Reading your image',
  url: 'Opening the website and taking a screenshot',
  figma: 'Fetching the frame from Figma',
};

const STEPS = [
  'Finding the colors',
  'Matching the fonts',
  'Arranging the home page sections',
  'Checking that every text is easy to read',
];

/** Shown while the AI works: a short list of steps and a skeleton of the result. */
export function GeneratingState({ kind }: { kind: DesignSourceKind }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const steps = [FIRST_STEP[kind], ...STEPS];
  // Advances every 6 seconds and stays on the last step.
  const current = Math.min(Math.floor(seconds / 6), steps.length - 1);

  return (
    <div className="enter-up flex flex-col gap-4" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
          <WandSparkles className="size-4.5 motion-safe:animate-pulse" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">Designing your storefront</p>
          <p className="text-xs text-slate-500">
            Usually 10 to 40 seconds{seconds > 0 ? `, ${String(seconds)}s so far` : ''}
          </p>
        </div>
      </div>
      <ol className="flex flex-col gap-2">
        {steps.map((step, index) => (
          <li
            key={step}
            className={
              index < current
                ? 'text-sm text-slate-400 line-through decoration-slate-300'
                : index === current
                  ? 'text-sm font-medium text-violet-700'
                  : 'text-sm text-slate-400'
            }
          >
            {step}
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-2" aria-hidden>
        <Skeleton className="h-6 w-full" />
        <div className="flex gap-2">
          <Skeleton className="h-16 flex-1" />
          <Skeleton className="h-16 flex-1" />
          <Skeleton className="h-16 flex-1" />
        </div>
      </div>
    </div>
  );
}
