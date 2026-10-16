import clsx from 'clsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'accent' | 'outline' | 'soft' | 'danger' | 'soft-danger'

type Size = 'sm' | 'md' | 'lg' | 'xl'
type Radius = 12 | 14 | 16

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  /** sm＝卡片列內、依文字寬度；md＝一般整列按鈕；lg＝頁面主要送出鈕；xl＝開啟通知這種單一大按鈕 */
  size?: Size
  /** 圓角（px）；不給就用該尺寸的預設值 */
  radius?: Radius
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

// 尺寸與圓角分開寫，不靠 className 覆蓋 w-full、rounded 等：兩個衝突的 class 同時存在時，以 CSS 檔內順序決定誰贏，不可靠
const SIZE_CLASS: Record<Size, string> = {
  sm: 'min-h-11 shrink-0 px-[18px] text-sm',
  md: 'min-h-[52px] w-full px-4 text-[15px]',
  lg: 'min-h-14 w-full px-4 text-[17px]',
  xl: 'min-h-[60px] w-full px-4 text-lg',
}

const DEFAULT_RADIUS: Record<Size, Radius> = { sm: 12, md: 14, lg: 16, xl: 16 }

const RADIUS_CLASS: Record<Radius, string> = {
  12: 'rounded-xl',
  14: 'rounded-[14px]',
  16: 'rounded-2xl',
}

export function Button({
  variant = 'primary',
  size = 'md',
  radius,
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
        'flex items-center justify-center gap-2 font-bold transition-colors disabled:opacity-50',
        SIZE_CLASS[size],
        RADIUS_CLASS[radius ?? DEFAULT_RADIUS[size]],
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
