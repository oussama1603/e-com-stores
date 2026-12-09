'use client';

import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <TriangleAlert className="size-7" aria-hidden />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        We could not load this page. If the problem continues, check that the API server is running.
      </p>
      <Button
        variant="outline"
        className="mt-6"
        onClick={reset}
        icon={<RefreshCw className="size-4" />}
      >
        Try again
      </Button>
    </main>
  );
}
