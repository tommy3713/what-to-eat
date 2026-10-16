import clsx from 'clsx'
import { Search } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import { RECIPE_CATEGORIES } from '../../lib/categories'
import { RecipeFeedbackBanner } from '../feedback/RecipeFeedbackBanner'
import { formatQuantity, parseQuantity } from '../../lib/quantity'
import { draftToInput, useRecipeDraft } from './recipe-draft'
import { RecipeVideoField } from './RecipeVideoField'
import { SelectedTags } from './SelectedTags'
import { StepsEditor } from './StepsEditor'
import { useSaveRecipe, useSetRecipeActive } from './use-recipes'

const LABEL = 'text-[13px] font-medium text-muted'
const TEXT_INPUT = 'h-12 rounded-xl border border-border bg-surface px-3.5 text-base outline-none focus:border-primary'

function SectionTitle({ title, note }: { title: string; note: string }) {
  return (
    <div className="mx-5 mt-[22px] flex items-baseline justify-between">
      <span className="text-[13px] font-bold text-muted">{title}</span>
      <span className="text-xs text-muted">{note}</span>
    </div>
  )
}

function PickerLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="flex h-11 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-primary text-sm font-bold active:bg-primary-tint"
    >
      <Search aria-hidden="true" size={16} strokeWidth={2} />
      {children}
    </Link>
  )
}

/** /chef/recipes/new、/chef/recipes/:id：食譜編輯 */
export function RecipeEditPage() {
  const { draft, update, recipe, ingredientsById } = useRecipeDraft()
  const navigate = useNavigate()
  const save = useSaveRecipe()
  const setActive = useSetRecipeActive()
  const [validationError, setValidationError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = draftToInput(draft, ingredientsById)
    if (!result.ok) {
      setValidationError(result.error)
      return
    }
    setValidationError(null)
    save.mutate({ id: recipe?.id, input: result.input }, { onSuccess: () => navigate('/chef/recipes') })
  }

  function toggleActive() {
    if (!recipe) return
    setActive.mutate(
      { id: recipe.id, active: !recipe.is_active },
      { onSuccess: () => navigate('/chef/recipes') },
    )
  }

  const ingredientTags = draft.lines.map((line) => {
    const ingredient = ingredientsById.get(line.ingredientId)
    const quantity = parseQuantity(line.quantity)
    return {
      id: line.ingredientId,
      name: ingredient?.name ?? '（已刪除的食材）',
      detail: quantity === null ? '未填數量' : `${formatQuantity(quantity)} ${ingredient?.unit ?? ''}`,
    }
  })
  const seasoningTags = draft.seasoningIds.map((id) => ({ id, name: ingredientsById.get(id)?.name ?? '（已刪除的食材）' }))
  const error = validationError ?? (save.isError ? '儲存失敗，請再試一次。' : null)

  return (
    <form onSubmit={handleSubmit} className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader
        title={recipe ? '編輯食譜' : '新增食譜'}
        to="/chef/recipes"
        backLabel="返回食譜"
        right={
          recipe && (
            <button
              type="button"
              onClick={toggleActive}
              disabled={setActive.isPending}
              className={clsx(
                'h-11 px-3 text-sm font-medium disabled:opacity-50',
                recipe.is_active ? 'text-danger-ink' : 'text-primary',
              )}
            >
              {recipe.is_active ? '停用' : '重新啟用'}
            </button>
          )
        }
      />

      <div className="flex-1 pb-6">
        {recipe && <RecipeFeedbackBanner recipeId={recipe.id} />}
        {recipe && !recipe.is_active && (
          <Notice className="mx-5 mt-2" title="這道食譜已停用">
            不會出現在菜單上。按右上角「重新啟用」可以恢復。
          </Notice>
        )}
        {setActive.isError && (
          <p role="alert" className="mx-5 mt-2 text-[13px] text-danger-ink">
            {recipe?.is_active ? '停用' : '啟用'}失敗，請再試一次。
          </p>
        )}

        <label className="mx-5 mt-3.5 flex flex-col gap-1.5">
          <span className={LABEL}>菜名</span>
          <input
            value={draft.name}
            onChange={(e) => update({ name: e.target.value })}
            className={clsx(TEXT_INPUT, 'font-bold')}
          />
        </label>

        <label className="mx-5 mt-3.5 flex flex-col gap-1.5">
          <span className={LABEL}>一句說明（會顯示在菜單上）</span>
          <input value={draft.description} onChange={(e) => update({ description: e.target.value })} className={TEXT_INPUT} />
        </label>

        <div className="mx-5 mt-3.5 flex flex-col gap-1">
          <span className={LABEL}>分類（菜單會依此分組）</span>
          <div role="radiogroup" aria-label="分類" className="flex flex-wrap gap-x-2">
            {RECIPE_CATEGORIES.map((category) => {
              const selected = draft.category === category
              return (
                <button
                  key={category}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => update({ category })}
                  className="flex h-11 items-center"
                >
                  <span
                    className={clsx(
                      'flex h-10 items-center rounded-full border px-4 text-sm',
                      selected ? 'border-primary bg-primary font-bold text-white' : 'border-border bg-surface font-medium',
                    )}
                  >
                    {category}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <SectionTitle title={`主要食材・已選 ${draft.lines.length} 項`} note="做菜時會扣庫存" />
        <div className="mx-5 mt-2 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3">
          <SelectedTags
            tags={ingredientTags}
            emptyText="還沒有選主要食材"
            onRemove={(id) => update({ lines: draft.lines.filter((l) => l.ingredientId !== id) })}
          />
          <PickerLink to="ingredients">搜尋並選擇食材與數量</PickerLink>
        </div>

        <SectionTitle title={`調味料・已選 ${draft.seasoningIds.length} 項`} note="只檢查有沒有，不扣數量" />
        <div className="mx-5 mt-2 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3">
          <SelectedTags
            tags={seasoningTags}
            emptyText="還沒有選調味料"
            onRemove={(id) => update({ seasoningIds: draft.seasoningIds.filter((s) => s !== id) })}
          />
          <PickerLink to="seasonings">搜尋並選擇調味料</PickerLink>
        </div>

        <SectionTitle title="做菜影片" note="選填・只有你看得到" />
        <RecipeVideoField value={draft.videoUrl} onChange={(videoUrl) => update({ videoUrl })} />

        <SectionTitle title={`備料・共 ${draft.prepSteps.length} 步`} note="洗、切、醃・選填" />
        <div className="mx-5 mt-2">
          <StepsEditor noun="備料" steps={draft.prepSteps} onChange={(prepSteps) => update({ prepSteps })} />
        </div>

        <SectionTitle title={`做法・共 ${draft.steps.length} 步`} note="開火之後・選填" />
        <div className="mx-5 mt-2">
          <StepsEditor noun="步驟" steps={draft.steps} onChange={(steps) => update({ steps })} />
        </div>
      </div>

      <BottomBar>
        {error && (
          <p role="alert" className="text-[13px] text-danger-ink">
            {error}
          </p>
        )}
        <Button type="submit" loading={save.isPending}>
          {save.isPending ? '儲存中…' : '儲存食譜'}
        </Button>
      </BottomBar>
    </form>
  )
}
