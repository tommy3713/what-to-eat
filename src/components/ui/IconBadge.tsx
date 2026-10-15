import clsx from 'clsx'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  size?: 'md' | 'lg'
}

/** 頁首的黃色圓角方塊圖示 */
export function IconBadge({ children, size = 'md' }: Props) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        'flex items-center justify-center bg-accent text-text',
        size === 'md' ? 'h-14 w-14 rounded-2xl' : 'h-24 w-24 rounded-[28px]',
      )}
    >
      {children}
    </div>
  )
}
