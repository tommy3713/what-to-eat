import { Link } from 'react-router'
import { RatingText } from '../feedback/RatingText'
import type { RatingSummary } from '../feedback/use-feedback'
import type { RecipeWithStatus } from './recipe-status'
import { linesSummary, missingLabel } from './recipe-status'

/** 食譜列表的一張卡：菜名、可做／缺什麼、食材摘要、建議優先吃 */
export function RecipeCard({ recipe, rating }: { recipe: RecipeWithStatus; rating: RatingSummary | undefined }) {
  const summary = linesSummary(recipe)
  return (
    <Link
      to={`/chef/recipes/${recipe.id}`}
      className="flex flex-col gap-2 rounded-2xl border border-border bg-surface px-4 py-3.5 active:bg-bg"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-wrap items-baseline gap-x-2 pt-px">
          <span className="text-[17px] font-bold">{recipe.name}</span>
          <span className="text-[13px]">
            <RatingText summary={rating} variant="compact" />
          </span>
        </span>
        {recipe.short ? (
          <span className="max-w-[60%] rounded-full bg-danger-soft px-2.5 py-[3px] text-right text-xs font-bold text-danger-ink">
            {missingLabel(recipe.missing)}
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-ok-soft px-2.5 py-[3px] text-xs font-bold text-ok-ink">可做</span>
        )}
      </div>
      <span className="text-[13px] text-muted">{summary || '還沒有設定食材'}</span>
      {recipe.usesExpiring && (
        <span className="self-start rounded-full bg-warn-soft px-2.5 py-[3px] text-xs font-bold text-warn-ink">
          可消耗快過期食材
        </span>
      )}
    </Link>
  )
}
