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
    'border-transparent bg-(--sf-primary) text-(--sf-on-primary) hover:bg-(--sf-primary-hover) hover:text-(--sf-on-primary)',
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
    'inline-flex items-center justify-center gap-2 rounded-(--sf-radius) border font-medium whitespace-nowrap no-underline transition-colors duration-150 hover:no-underline',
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
