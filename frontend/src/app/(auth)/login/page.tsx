import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { safeRedirectPath } from '@/lib/safe-redirect';
import { getCurrentUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const nextPath = safeRedirectPath(Array.isArray(next) ? next[0] : next);

  if (await getCurrentUser()) redirect(nextPath);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-2 text-sm text-slate-500">Welcome back. Sign in to manage your stores.</p>
      <LoginForm nextPath={nextPath} />
      <p className="mt-8 text-center text-sm text-slate-500">
        New to Multistore?{' '}
        <Link href="/register" className="font-medium text-violet-600">
          Create an account
        </Link>
      </p>
    </>
  );
}
