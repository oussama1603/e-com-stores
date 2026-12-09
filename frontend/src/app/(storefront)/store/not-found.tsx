import { Store } from 'lucide-react';

/** Shown when no store matches the address (layout-level 404). */
export default function StoreMissing() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-violet-50 text-violet-600">
        <Store className="size-7" aria-hidden />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Store not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        There is no store at this address. Check the link and try again.
      </p>
    </main>
  );
}
