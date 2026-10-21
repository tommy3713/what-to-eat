import clsx from 'clsx'
import type { MissingItem } from '../../lib/makeable'
import { formatQuantity } from '../../lib/quantity'
import { RatingText } from '../feedback/RatingText'
import type { RatingSummary } from '../feedback/use-feedback'
import { SectionTitle } from './SectionTitle'
import { StepsList } from './StepsList'
import type { Recipe } from './use-recipes'
import { VideoLinkButton } from './VideoLinkButton'

type Props = {
  recipe: Recipe
  /** 依目前庫存缺的食材（§5.4 missingFor） */
  missing: readonly MissingItem[]
  /** undefined＝評分還在讀取，先不顯示 */
  rating: RatingSummary | undefined | null
}

const MISSING_CHIP = 'shrink-0 rounded-full bg-danger-soft px-2.5 py-[3px] text-xs font-bold text-danger-ink'

/** 唯讀食譜內容（SPEC D21、§5.8）：沒有任何可修改的欄位 */
export function RecipeDetail({ recipe, missing, rating }: Props) {
  const missingById = new Map(missing.map((m) => [m.ingredient.id, m]))
  const mains = recipe.lines.filter((l) => !l.ingredient.is_seasoning)
  const seasonings = recipe.lines.filter((l) => l.ingredient.is_seasoning)

  return (
    <>
      <div className="mx-5 mt-2.5 flex flex-col gap-2">
        <h2 className="text-2xl font-bold">{recipe.name}</h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-bold">{recipe.category}</span>
          {rating !== undefined && (
            <span className="text-sm text-muted">
              平均評分 <RatingText summary={rating ?? undefined} />
            </span>
          )}
        </div>
        {recipe.description && <p className="text-[15px] leading-relaxed text-muted">{recipe.description}</p>}
      </div>

      {recipe.video_url && <VideoLinkButton url={recipe.video_url} className="mx-5 mt-3.5" />}

      <SectionTitle title={`主要食材・${mains.length} 項`} note="依目前庫存，缺的會標出來" />
      {mains.length === 0 ? (
        <p className="mx-5 mt-2 rounded-2xl border border-border bg-surface px-4 py-3.5 text-sm text-muted">沒有主要食材</p>
      ) : (
        <ul className="mx-5 mt-2 flex flex-col rounded-2xl border border-border bg-surface px-4 py-0.5">
          {mains.map(({ ingredient, quantity }) => {
            const m = missingById.get(ingredient.id)
            return (
              <li
                key={ingredient.id}
                className="flex min-h-[44px] items-center gap-2.5 border-divider [&:not(:first-child)]:border-t"
              >
                <span className="flex-1 text-[15px] font-medium">{ingredient.name}</span>
                {m && !m.isSeasoning && (
                  <span className={MISSING_CHIP}>
                    缺 {formatQuantity(m.short)} {ingredient.unit}
                  </span>
                )}
                <span className="min-w-14 text-right text-[15px] font-bold">
                  {quantity === null ? '' : `${formatQuantity(quantity)} ${ingredient.unit}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <SectionTitle title={`調味料・${seasonings.length} 項`} note="只看有沒有" />
      {seasonings.length === 0 ? (
        <p className="mx-5 mt-2 rounded-2xl border border-border bg-surface px-4 py-3.5 text-sm text-muted">沒有調味料</p>
      ) : (
        <ul className="mx-5 mt-2 flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-3">
          {seasonings.map(({ ingredient }) => {
            const absent = missingById.has(ingredient.id)
            return (
              <li
                key={ingredient.id}
                className={clsx(
                  'flex h-8 items-center rounded-2xl px-3 text-[13px]',
                  absent ? 'bg-danger-soft font-bold text-danger-ink' : 'bg-chip font-medium',
                )}
              >
                {absent ? `${ingredient.name}・沒有` : ingredient.name}
              </li>
            )
          })}
        </ul>
      )}

      <SectionTitle title={`備料・共 ${recipe.prepSteps.length} 步`} note="洗、切、醃" />
      <StepsList steps={recipe.prepSteps} emptyText="沒有寫備料" />

      <SectionTitle title={`做法・共 ${recipe.steps.length} 步`} note="開火之後" />
      <StepsList steps={recipe.steps} emptyText="沒有寫做法" />
    </>
  )
}
