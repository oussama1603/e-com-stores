import { LayoutDashboard, PlusCircle, Store, type LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Returns true when the item should be highlighted for the current path. */
  isActive: (pathname: string) => boolean;
}

export const MAIN_NAV: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    isActive: (p) => p === '/dashboard',
  },
  {
    label: 'My Stores',
    href: '/stores',
    icon: Store,
    isActive: (p) => p === '/stores' || (p.startsWith('/stores/') && p !== '/stores/new'),
  },
  {
    label: 'Create Store',
    href: '/stores/new',
    icon: PlusCircle,
    isActive: (p) => p === '/stores/new',
  },
];
