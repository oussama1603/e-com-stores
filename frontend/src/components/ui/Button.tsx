import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap border ' +
  'transition-colors duration-150 cursor-pointer select-none ' +
  'disabled:cursor-not-allowed disabled:opacity-60 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600';

const variants: Record<Variant, string> = {
  primary:
    'bg-violet-600 border-violet-600 text-white hover:bg-violet-700 hover:border-violet-700 shadow-sm',
  secondary:
    'bg-violet-50 border-violet-50 text-violet-700 hover:bg-violet-100 hover:border-violet-100',
  outline: 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300',
  ghost: 'bg-transparent border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-red-600 border-red-600 text-white hover:bg-red-700 hover:border-red-700 shadow-sm',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-base',
};

interface StyleProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export function buttonClasses(
  { variant = 'primary', size = 'md' }: StyleProps = {},
  className?: string,
) {
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ComponentProps<'button'>, StyleProps {
  loading?: boolean;
}

export function Button({
  variant,
  size,
  icon,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size }, className)}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends ComponentProps<typeof Link>, StyleProps {}

export function ButtonLink({
  variant,
  size,
  icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={buttonClasses({ variant, size }, cn('no-underline hover:no-underline', className))}
      {...props}
    >
      {icon}
      {children}
    </Link>
  );
}
