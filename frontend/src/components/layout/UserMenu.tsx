'use client';

import type { AuthUser } from '@multistore/shared';
import { ChevronDown, LayoutDashboard, LogOut, Store } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Dropdown from 'react-bootstrap/Dropdown';
import { useToast } from '@/components/providers/ToastProvider';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/api-error';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

const itemClass =
  'flex items-center gap-2.5 text-sm text-slate-700 no-underline hover:no-underline';

export function UserMenu({ user }: { user: AuthUser }) {
  const router = useRouter();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await api.post('/api/auth/logout');
      router.replace('/login');
      router.refresh();
    } catch (error) {
      toast.error('Could not sign out', errorMessage(error));
      setSigningOut(false);
    }
  }

  return (
    <Dropdown align="end">
      <Dropdown.Toggle
        as="button"
        id="user-menu"
        className="flex cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-2 py-1.5 text-start transition-colors duration-150 after:hidden hover:bg-slate-100"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-violet-600 text-xs font-semibold text-white">
          {initials(user.name)}
        </span>
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-sm font-medium text-slate-900">{user.name}</span>
          <span className="text-xs text-slate-500">{user.email}</span>
        </span>
        <ChevronDown className="hidden size-4 text-slate-400 sm:block" aria-hidden />
      </Dropdown.Toggle>

      <Dropdown.Menu className="mt-2 min-w-56">
        <div className="px-3 py-2 sm:hidden">
          <p className="text-sm font-medium text-slate-900">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>
        <Dropdown.Divider className="sm:hidden" />
        <Dropdown.Item as={Link} href="/dashboard" className={itemClass}>
          <LayoutDashboard className="size-4 text-slate-400" aria-hidden />
          Dashboard
        </Dropdown.Item>
        <Dropdown.Item as={Link} href="/stores" className={itemClass}>
          <Store className="size-4 text-slate-400" aria-hidden />
          My Stores
        </Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item
          as="button"
          onClick={signOut}
          disabled={signingOut}
          className="flex items-center gap-2.5 text-sm text-red-600"
        >
          <LogOut className="size-4" aria-hidden />
          {signingOut ? 'Signing out...' : 'Sign out'}
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
}
