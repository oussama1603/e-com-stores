import 'server-only';
import type { ApiSuccess, AuthUser } from '@multistore/shared';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { ApiError } from './api-error';
import { serverFetch } from './server-api';

/**
 * The signed-in user, or null. Verified by the API on every request, and cached
 * for the duration of one render so layouts and pages can share it.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  try {
    const { data } = await serverFetch<ApiSuccess<AuthUser>>('/api/auth/me');
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/** For admin pages: returns the user or redirects to the login page. */
export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}
