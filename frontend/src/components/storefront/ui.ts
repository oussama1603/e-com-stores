import { cn } from '@/lib/cn';

/*
 * Shared storefront class names. Every color, radius and font comes from the
 * theme variables set on the store wrapper (see theme-style.ts).
 */
export const container = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

export const sectionY = 'py-(--sf-section-y)';

export const headingFont = 'font-(family-name:--sf-font-heading)';

type Variant = 'primary' | 'outline' | 'soft' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary:
    'border-transparent bg-(--sf-primary) text-(--sf-on-primary) shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--sf-primary)_60%,transparent)] hover:bg-(--sf-primary-hover) hover:text-(--sf-on-primary) hover:shadow-[0_14px_30px_-10px_color-mix(in_srgb,var(--sf-primary)_70%,transparent)] hover:-translate-y-px',
  outline:
    'border-(--sf-border) bg-(--sf-surface) text-(--sf-text) hover:border-(--sf-primary) hover:text-(--sf-primary)',
  soft: 'border-transparent bg-(--sf-primary-soft) text-(--sf-primary) hover:text-(--sf-primary-hover)',
  ghost: 'border-transparent bg-transparent text-(--sf-text) hover:bg-(--sf-primary-soft)',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-7 text-base',
};

export function sfButton(
  { variant = 'primary', size = 'md' }: { variant?: Variant; size?: Size } = {},
  className?: string,
) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-(--sf-button-radius) border font-medium whitespace-nowrap no-underline transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out hover:no-underline active:translate-y-0 active:scale-[0.97]',
    'cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--sf-primary)',
    variants[variant],
    sizes[size],
    className,
  );
}

export const sfInput =
  'block h-11 w-full rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface) px-3 text-sm text-(--sf-text) placeholder:text-(--sf-muted) focus:border-(--sf-primary) focus:outline-none focus:ring-2 focus:ring-(--sf-primary-soft) aria-[invalid=true]:border-red-500';

export const sfCard = 'rounded-(--sf-radius) border border-(--sf-border) bg-(--sf-surface)';
