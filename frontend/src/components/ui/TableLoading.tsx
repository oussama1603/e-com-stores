import { Skeleton } from '@/components/ui/Skeleton';

/** Loading placeholder for a list page: a toolbar and a few table rows. */
export function TableLoading({ label, tabs = false }: { label: string; tabs?: boolean }) {
  return (
    <div aria-busy="true" aria-label={label}>
      {tabs ? (
        <div className="mb-4 flex gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-24 rounded-full" />
          ))}
        </div>
      ) : (
        <Skeleton className="mb-4 h-4 w-72" />
      )}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4">
          <Skeleton className="h-10 rounded-lg" />
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-b border-slate-100 px-4 py-3.5 last:border-0"
          >
            <Skeleton className="h-4 w-12" />
            <div className="flex-1">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-2 h-3 w-40" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Loading placeholder for a detail page: a header card and two columns of cards. */
export function DetailLoading({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label}>
      <Skeleton className="mb-4 h-4 w-24" />
      <Skeleton className="mb-6 h-24 rounded-xl" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-72 rounded-xl" />
        <div className="space-y-6">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
