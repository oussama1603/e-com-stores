import {
  ArrowRight,
  BarChart3,
  Banknote,
  Boxes,
  CreditCard,
  Globe2,
  LayoutGrid,
  Palette,
  Sheet,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  UserPlus,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { OrderJourney } from '@/components/landing/OrderJourney';
import { Logo } from '@/components/layout/Logo';
import { cn } from '@/lib/cn';
import { stagger } from '@/lib/motion';
import { getCurrentUser } from '@/lib/session';

export const metadata: Metadata = {
  title: { absolute: 'Multistore: run all of your online stores from one place' },
  description:
    'Create beautiful online stores in minutes, take orders with cash on delivery or card, and manage every store from one dashboard.',
};

const STEPS = [
  {
    icon: UserPlus,
    title: 'Create your account',
    text: 'Sign up for free in under a minute. One account holds every store you will ever run.',
  },
  {
    icon: Store,
    title: 'Launch a store',
    text: 'Pick a name, language and currency. Describe the look you want, or keep our polished default design.',
  },
  {
    icon: Boxes,
    title: 'Add your products',
    text: 'Photos, prices, stock and optional SKUs. Group them in categories so shoppers find them fast.',
  },
  {
    icon: ShoppingBag,
    title: 'Take orders',
    text: 'Share your store link. Orders arrive in your dashboard, and in your Google Sheet if you want.',
  },
];

const FEATURES = [
  {
    icon: LayoutGrid,
    title: 'Every store, one dashboard',
    text: 'Switch between stores in a click. Revenue, orders and low-stock alerts per store and for the whole business.',
  },
  {
    icon: Palette,
    title: 'Designs that sell',
    text: 'A modern storefront out of the box, or a custom theme generated from your own description.',
  },
  {
    icon: Globe2,
    title: 'Any language, any direction',
    text: 'English, French, Arabic, Spanish, German, Portuguese and Lithuanian storefronts, with full right-to-left support.',
  },
  {
    icon: Truck,
    title: 'Delivery your way',
    text: 'Home and stop desk prices for all 58 wilayas from one file, or simple flat rates for other countries.',
  },
  {
    icon: Banknote,
    title: 'Cash on delivery',
    text: 'A quick order form right on the product page: name, phone, wilaya, done. No account needed for shoppers.',
  },
  {
    icon: CreditCard,
    title: 'Card payments',
    text: 'Connect Stripe and accept cards securely, alongside or instead of cash on delivery.',
  },
  {
    icon: Sheet,
    title: 'Orders in Google Sheets',
    text: 'Every new order lands as a row in your sheet, ready for your team or your delivery company.',
  },
  {
    icon: BarChart3,
    title: 'Clear numbers',
    text: 'See what sells, what runs low and how each store grows, without spreadsheets of your own.',
  },
];

const STORES = [
  { name: 'Bazar Djazair', tag: 'Arabic · DZD', hue: '#7c3aed', rot: '-6deg' },
  { name: 'Maison Lumière', tag: 'French · EUR', hue: '#a855f7', rot: '4deg' },
  { name: 'Northwind Outfitters', tag: 'English · USD', hue: '#6d28d9', rot: '-2deg' },
];

const primaryBtn =
  'group inline-flex items-center justify-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white no-underline shadow-[0_12px_30px_-10px_rgb(124_58_237/0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:text-white hover:no-underline hover:shadow-[0_18px_40px_-12px_rgb(124_58_237/0.8)]';
const ghostBtn =
  'inline-flex items-center justify-center gap-2 rounded-full border border-violet-200 bg-white px-6 py-3 text-sm font-semibold text-violet-700 no-underline transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:no-underline';

export default async function LandingPage() {
  const user = await getCurrentUser().catch(() => null);

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-violet-100/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link href="/" className="no-underline hover:no-underline" aria-label="Multistore home">
            <Logo />
          </Link>
          <nav className="ms-4 hidden items-center gap-6 text-sm font-medium md:flex">
            {[
              ['#what', 'What is Multistore'],
              ['#how', 'How it works'],
              ['#features', 'Features'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="text-slate-600 no-underline transition-colors hover:text-violet-700 hover:no-underline"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            {user ? (
              <Link href="/dashboard" className={cn(primaryBtn, 'px-5 py-2.5')}>
                Go to dashboard
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-3 py-2.5 text-sm font-semibold whitespace-nowrap text-slate-700 sm:px-4 no-underline transition-colors hover:bg-violet-50 hover:text-violet-700 hover:no-underline"
                >
                  Log in
                </Link>
                <Link href="/register" className={cn(primaryBtn, 'px-5 py-2.5')}>
                  Register
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative isolate">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <span className="drift absolute -top-40 -end-32 size-[34rem] rounded-full bg-violet-300/40 blur-3xl" />
            <span
              style={{ '--delay': '-7s' } as CSSProperties}
              className="drift absolute top-60 -start-40 size-[28rem] rounded-full bg-fuchsia-200/40 blur-3xl"
            />
            <span className="absolute inset-0 bg-[radial-gradient(rgb(124_58_237/0.12)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)] [background-size:24px_24px]" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-16 pb-24 lg:grid-cols-[1fr_1.1fr] lg:pt-24">
            <div className="relative z-10">
              <span
                style={stagger(0)}
                className="enter-up inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-3 py-1 text-xs font-semibold text-violet-700 shadow-sm"
              >
                <Sparkles className="size-3.5" aria-hidden />
                One account. As many stores as you need.
              </span>
              <h1
                style={stagger(1)}
                className="enter-up mt-6 text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl"
              >
                Launch, run and grow{' '}
                <span className="bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500 bg-clip-text text-transparent">
                  all your online stores
                </span>{' '}
                from one place.
              </h1>
              <p style={stagger(2)} className="enter-up mt-6 max-w-xl text-lg text-slate-600">
                Multistore gives you beautiful storefronts, cash on delivery and card payments,
                delivery prices per wilaya and a single dashboard for every order.
              </p>
              <div style={stagger(3)} className="enter-up mt-9 flex flex-wrap gap-3">
                <Link href={user ? '/dashboard' : '/register'} className={primaryBtn}>
                  {user ? 'Go to dashboard' : 'Create your free account'}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <a href="#how" className={ghostBtn}>
                  See how it works
                </a>
              </div>
              <dl style={stagger(4)} className="enter-up mt-12 grid max-w-md grid-cols-3 gap-6">
                {[
                  ['7', 'languages'],
                  ['2', 'ways to get paid'],
                  ['∞', 'stores per account'],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt className="text-3xl font-extrabold text-violet-700">{value}</dt>
                    <dd className="m-0 mt-1 text-sm text-slate-500">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Below the text on small screens, a little smaller; beside it from lg up. */}
            <div
              style={stagger(3)}
              className="enter-up relative z-0 mx-auto w-full max-w-lg lg:max-w-none"
            >
              {/* A soft glow with no edges, so the animation reads as part of the background. */}
              <div
                aria-hidden
                className="absolute -inset-[12%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(221_214_254/0.75),rgb(245_208_254/0.35)_55%,transparent)] blur-2xl"
              />
              <OrderJourney />
            </div>
          </div>
        </section>

        {/* What is Multistore */}
        <section id="what" className="scroll-mt-20 bg-violet-50/60 py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 lg:grid-cols-2">
            <div className="reveal">
              <p className="text-sm font-semibold tracking-widest text-violet-600 uppercase">
                What is Multistore?
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                Many shops, one place to run them.
              </h2>
              <p className="mt-5 text-lg text-slate-600">
                Most sellers do not stop at one store. A fashion shop, a store for another country,
                a quick test for a new product. Multistore lets you open each of them in minutes,
                with its own name, address, language, currency and design.
              </p>
              <p className="mt-4 text-lg text-slate-600">
                Behind the scenes everything stays together: one login, one dashboard, every order
                and every product of every store in reach.
              </p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {[
                  'Own web address for each store',
                  'Own language and currency',
                  'Own design and delivery prices',
                  'Shared dashboard and numbers',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm font-medium">
                    <span className="flex size-6 items-center justify-center rounded-full bg-violet-600 text-white">
                      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                        <path
                          d="M3.5 8.5l3 3 6-7"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* One account fanning out to several stores */}
            <div className="reveal relative mx-auto aspect-square w-full max-w-md">
              <div className="absolute inset-[18%] rounded-full border-2 border-dashed border-violet-200" />
              <div className="absolute inset-[36%] flex flex-col items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-[0_30px_60px_-20px_rgb(91_33_182/0.7)]">
                <LayoutGrid className="size-6 sm:size-8" aria-hidden />
                <span className="mt-1 text-center text-xs font-semibold sm:mt-2 sm:text-sm">
                  Your dashboard
                </span>
              </div>
              {STORES.map((store, index) => {
                const pos = ['top-0 start-[6%]', 'top-[40%] -end-4', 'bottom-0 start-[18%]'][index];
                return (
                  <div
                    key={store.name}
                    style={{ '--rot': store.rot, '--delay': `${index * -2}s` } as CSSProperties}
                    className={cn(
                      'float-y absolute w-32 rounded-2xl bg-white p-2.5 sm:w-40 sm:p-3 shadow-[0_24px_50px_-22px_rgb(76_29_149/0.45)] ring-1 ring-violet-100',
                      pos,
                    )}
                  >
                    <div
                      className="flex h-12 items-end rounded-xl p-2 sm:h-16"
                      style={{
                        background: `linear-gradient(135deg, ${store.hue}, ${store.hue}99)`,
                      }}
                    >
                      <Store className="size-5 text-white" aria-hidden />
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold">{store.name}</p>
                    <p className="text-xs text-slate-500">{store.tag}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="reveal mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold tracking-widest text-violet-600 uppercase">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                From sign-up to first order in four steps
              </h2>
            </div>
            <ol className="relative mt-16 grid gap-6 p-0 md:grid-cols-4">
              <span
                aria-hidden
                className="absolute inset-x-[12%] top-8 hidden h-0.5 bg-gradient-to-r from-violet-200 via-violet-400 to-violet-200 md:block"
              />
              {STEPS.map(({ icon: Icon, title, text }, index) => (
                <li
                  key={title}
                  className="reveal group relative list-none rounded-3xl border border-violet-100 bg-white p-6 text-center transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-24px_rgb(76_29_149/0.4)]"
                >
                  <span className="relative mx-auto -mt-14 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg ring-8 ring-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
                    <Icon className="size-7" aria-hidden />
                    <span className="absolute -end-2 -top-2 flex size-6 items-center justify-center rounded-full bg-white text-xs font-bold text-violet-700 shadow">
                      {index + 1}
                    </span>
                  </span>
                  <h3 className="mt-5 text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 bg-violet-50/60 py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="reveal mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold tracking-widest text-violet-600 uppercase">
                Features
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                Everything a store needs, already built in
              </h2>
            </div>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div
                  key={title}
                  className="reveal group rounded-3xl bg-white p-6 ring-1 ring-violet-100 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-26px_rgb(76_29_149/0.45)] hover:ring-violet-200"
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 transition-all duration-300 group-hover:bg-violet-600 group-hover:text-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-base font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Call to action */}
        <section className="px-5 py-24">
          <div className="reveal relative isolate mx-auto max-w-5xl overflow-hidden rounded-[36px] bg-gradient-to-br from-violet-600 via-purple-700 to-violet-900 px-6 py-16 text-center text-white sm:px-16">
            <span
              aria-hidden
              className="drift absolute -top-24 -end-20 -z-10 size-72 rounded-full bg-white/15 blur-2xl"
            />
            <span
              aria-hidden
              style={{ '--delay': '-9s' } as CSSProperties}
              className="drift absolute -bottom-28 -start-16 -z-10 size-72 rounded-full bg-fuchsia-400/25 blur-2xl"
            />
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              Your next store is a few clicks away.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-violet-100">
              Create your account, launch your first store and take your first order today.
            </p>
            <Link
              href={user ? '/dashboard' : '/register'}
              className="group mt-10 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-violet-700 no-underline shadow-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-violet-50 hover:text-violet-800 hover:no-underline"
            >
              {user ? 'Go to dashboard' : 'Register for free'}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-violet-100 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-slate-500 sm:flex-row">
          <Logo />
          <p className="m-0">© {new Date().getFullYear()} Multistore. Built for sellers.</p>
          <div className="flex gap-5">
            <Link href="/login" className="text-slate-500 no-underline hover:text-violet-700">
              Log in
            </Link>
            <Link href="/register" className="text-slate-500 no-underline hover:text-violet-700">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
