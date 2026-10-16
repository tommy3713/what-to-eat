import clsx from 'clsx'
import { Check } from 'lucide-react'
import type { MenuEntry } from '../../lib/order-session'
import { RatingText } from '../feedback/RatingText'
import type { RatingSummary } from '../feedback/use-feedback'
import { ExpiringChip } from '../orders/Chips'

type Props = {
  entry: MenuEntry
  rating: RatingSummary | undefined
  selected: boolean
  onToggle: () => void
  /** 其他人點了這道（名字） */
  others: string[]
  /** fixed 加點區不顯示「食材不足」（SPEC §5.7） */
  showShort: boolean
}

/** 用餐者菜單的一道菜：可勾選、說明、別人也點了、建議優先吃、食材不足 */
export function DinerDishCard({ entry, rating, selected, onToggle, others, showShort }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={clsx(
        'flex w-full items-center gap-3.5 rounded-[18px] bg-surface px-4 py-3.5 text-left',
        selected ? 'border-2 border-primary' : 'border-[1.5px] border-border',
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          selected ? 'bg-primary text-white' : 'border-2 border-border',
        )}
      >
        {selected && <Check size={18} strokeWidth={2.4} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-lg font-bold">{entry.name}</span>
        {entry.description && <span className="text-[13px] text-muted">{entry.description}</span>}
        <span className="text-[13px]">
          <RatingText summary={rating} />
        </span>
        {others.length > 0 && <span className="text-xs text-muted">{others.join('、')}也點了</span>}
        {showShort && entry.short && (
          <span className="mt-0.5 self-start rounded-full bg-soft px-2.5 py-[3px] text-xs font-medium text-muted">
            食材不足・廚師會先採買
          </span>
        )}
      </span>
      {entry.uses_expiring && <ExpiringChip />}
    </button>
  )
}
