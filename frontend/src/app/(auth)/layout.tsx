import { BarChart3, Globe2, LayoutGrid } from 'lucide-react';
import type { ReactNode } from 'react';
import { PageTransition } from '@/components/ui/PageTransition';
import { Logo } from '@/components/layout/Logo';

const HIGHLIGHTS = [
  {
    icon: LayoutGrid,
    title: 'Every store in one place',
    text: 'Manage products, orders and stock for all of your stores from a single account.',
  },
  {
    icon: Globe2,
    title: 'Launch in any language',
    text: 'Generate a ready-to-sell storefront in seconds, with right-to-left support built in.',
  },
  {
    icon: BarChart3,
    title: 'Clear numbers',
    text: 'Track revenue, orders and low-stock items per store and across your business.',
  },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-violet-600 via-violet-700 to-violet-900 p-12 text-white lg:flex lg:flex-col">
        {/* Decorative rings */}
        <div
          aria-hidden
          className="absolute -end-32 -top-32 size-96 rounded-full border border-white/10"
        />
        <div
          aria-hidden
          className="absolute -end-16 -top-16 size-64 rounded-full border border-white/10"
        />
        <div
          aria-hidden
          className="absolute -bottom-40 -start-40 size-[28rem] rounded-full bg-white/5"
        />

        <Logo inverted />
        <div className="relative mt-auto max-w-md">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight">
            Run all of your online stores from one dashboard.
          </h2>
          <ul className="mt-10 flex flex-col gap-6">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="mt-1 text-sm text-violet-100">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-sm text-violet-200">Multistore admin</p>
      </section>

      <section className="flex flex-col px-6 py-10 sm:px-12">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <PageTransition>{children}</PageTransition>
        </div>
      </section>
    </div>
  );
}
