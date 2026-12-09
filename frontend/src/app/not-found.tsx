import { ArrowLeft, SearchX } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-full bg-violet-50 text-violet-600">
        <SearchX className="size-7" aria-hidden />
      </div>
      <p className="text-sm font-semibold text-violet-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        The page you are looking for does not exist or has been moved.
      </p>
      <ButtonLink
        href="/dashboard"
        variant="outline"
        className="mt-6"
        icon={<ArrowLeft className="size-4" />}
      >
        Back to dashboard
      </ButtonLink>
    </main>
  );
}
