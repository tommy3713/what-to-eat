import clsx from 'clsx'
import { Check } from 'lucide-react'
import { RatingText } from '../feedback/RatingText'
import type { RatingSummary } from '../feedback/use-feedback'
import type { RecipeWithStatus } from '../recipes/recipe-status'
import { ExpiringChip, ShortChip } from './Chips'

type Props = {
  recipe: RecipeWithStatus
  rating: RatingSummary | undefined
  /** undefined＝唯讀（不顯示勾選框） */
  selected?: boolean
  onToggle?: () => void
}

/** /chef/start 的菜色卡：勾選、食材足夠或缺料、建議優先吃 */
export function RecipePickCard({ recipe, rating, selected, onToggle }: Props) {
  const body = (
    <>
      {selected !== undefined && (
        <span
          aria-hidden="true"
          className={clsx(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
            selected ? 'bg-primary text-white' : 'border-2 border-border',
          )}
        >
          {selected && <Check size={16} strokeWidth={2.6} />}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-[17px] font-bold">{recipe.name}</span>
        <span className="text-[13px] text-muted">
          {!recipe.short && '食材足夠・'}
          <RatingText summary={rating} variant="short" />
        </span>
      </span>
      <span className="flex max-w-[55%] flex-col items-end gap-1">
        {recipe.short && <ShortChip names={recipe.missing.map((m) => m.ingredient.name)} />}
        {recipe.usesExpiring && <ExpiringChip />}
      </span>
    </>
  )

  const box = 'flex min-h-[44px] w-full items-center gap-3 rounded-2xl bg-surface px-3.5 py-3 text-left'
  if (selected === undefined) return <div className={clsx(box, 'border-[1.5px] border-border')}>{body}</div>
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={clsx(box, selected ? 'border-2 border-primary' : 'border-[1.5px] border-border')}
    >
      {body}
    </button>
  )
}
