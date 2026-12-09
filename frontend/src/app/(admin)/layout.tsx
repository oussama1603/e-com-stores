import type { ReactNode } from 'react';
import { AdminShell } from '@/components/layout/AdminShell';
import { requireUser } from '@/lib/session';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AdminShell user={user}>{children}</AdminShell>;
}
