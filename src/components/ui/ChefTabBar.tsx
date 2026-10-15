import clsx from 'clsx'
import { BookOpen, House, ReceiptText, Refrigerator, SlidersHorizontal } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

type Tab = { to: string; label: string; Icon: LucideIcon; end?: boolean }

const TABS: Tab[] = [
  { to: '/chef', label: '首頁', Icon: House, end: true },
  { to: '/chef/inventory', label: '冰箱', Icon: Refrigerator },
  { to: '/chef/recipes', label: '食譜', Icon: BookOpen },
  { to: '/chef/orders', label: '訂單', Icon: ReceiptText },
  { to: '/chef/settings', label: '設定', Icon: SlidersHorizontal },
]

/** 廚師端底部分頁列 */
export function ChefTabBar() {
  return (
    <nav className="sticky bottom-0 flex border-t border-border bg-surface px-2 pb-[max(env(safe-area-inset-bottom),16px)] pt-2">
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            clsx(
              'flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px]',
              isActive ? 'font-bold text-text' : 'font-medium text-muted',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={clsx(
                  'flex h-7 items-center justify-center',
                  isActive && 'w-[52px] rounded-[14px] bg-accent',
                )}
              >
                <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
