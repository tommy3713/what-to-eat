import clsx from 'clsx'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ShortChip } from './Chips'

type Props = {
  /** 點菜名區進入唯讀食譜頁（SPEC D21） */
  recipeId: string
  name: string
  /** 點的人數；沒有就不顯示 ×N */
  count?: number
  /** 名字或說明，例：老婆、媽媽 */
  detail?: string
  /** 缺的食材名稱；null＝不缺 */
  missing?: string[] | null
  /** 「這次不做」等灰色樣式 */
  muted?: boolean
  action?: ReactNode
}

/** 廚師訂單頁的一道菜：菜名 ×N、誰點的、缺料、做好了／已做；菜名區和按鈕分開，點菜名看食譜 */
export function OrderDishCard({ recipeId, name, count, detail, missing = null, muted = false, action }: Props) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
      <Link
        to={`/chef/orders/recipes/${recipeId}`}
        className="flex min-h-[44px] min-w-0 flex-1 flex-col justify-center gap-1"
      >
        <div className={clsx('flex items-baseline gap-2 text-lg font-bold', muted && 'text-muted')}>
          <span>{name}</span>
          {count !== undefined && count > 0 && <span className={muted ? 'text-muted' : 'text-warn-ink'}>×{count}</span>}
          <ChevronRight aria-hidden="true" size={18} strokeWidth={2} className="shrink-0 self-center text-muted" />
          <span className="sr-only">看食譜</span>
        </div>
        {detail && <span className="text-sm text-muted">{detail}</span>}
        {missing && <ShortChip names={missing} />}
      </Link>
      {action}
    </div>
  )
}

/** ✓ 已做 */
export function CookedBadge() {
  return (
    <span className="flex h-8 shrink-0 items-center rounded-full bg-ok-soft px-3 text-[13px] font-bold text-ok-ink">
      ✓ 已做
    </span>
  )
}
