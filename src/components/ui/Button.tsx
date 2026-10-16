import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'accent' | 'outline' | 'soft' | 'danger' | 'soft-danger'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  loading?: boolean
  icon?: ReactNode
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'bg-primary text-white active:bg-primary-pressed',
  accent: 'bg-accent text-text active:brightness-95',
  outline: 'border-[1.5px] border-primary bg-surface text-text active:bg-primary-tint',
  soft: 'bg-soft text-text active:bg-border',
  danger: 'bg-danger text-white active:bg-danger-ink',
  'soft-danger': 'bg-soft text-danger-ink active:bg-border',
}

export function Button({
  variant = 'primary',
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx(
        'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] px-4 text-[15px] font-bold transition-colors disabled:opacity-50',
        VARIANT_CLASS[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
