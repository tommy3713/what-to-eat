import { useMemo, useState } from 'react'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { FilterChips } from '../../components/ui/FilterChips'
import { IngredientForm } from '../inventory/IngredientForm'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { QuantityStepper } from '../../components/ui/QuantityStepper'
import { SearchInput } from '../../components/ui/SearchInput'
import { INGREDIENT_CATEGORIES, sortIngredients } from '../../lib/ingredient-categories'
import { validStockByIngredient } from '../../lib/makeable'
import { formatQuantity, parseQuantity, quantityStep } from '../../lib/quantity'
import { NewIngredientButton } from './NewIngredientButton'
import { PickerRow } from './PickerRow'
import { newIngredientName, selectCreated, useRecipeDraft } from './recipe-draft'
import { usePickerBack } from './use-picker-back'

const FILTERS = ['全部', '已選', ...INGREDIENT_CATEGORIES.filter((c) => c !== '調味料')] as const
type Filter = (typeof FILTERS)[number]

/** /chef/recipes/:id/ingredients：主要食材選擇頁（勾選後填需要數量，必填且 > 0） */
export function IngredientPickerPage() {
  const { draft, update, ingredients, inventory, today } = useRecipeDraft()
  const back = usePickerBack()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('全部')
  const [creating, setCreating] = useState(false)

  const stock = useMemo(() => validStockByIngredient(inventory, today), [inventory, today])
  const quantities = new Map(draft.lines.map((l) => [l.ingredientId, l.quantity]))
  const invalidCount = draft.lines.filter((l) => parseQuantity(l.quantity) === null).length

  const q = query.trim().toLowerCase()
  const visible = sortIngredients(ingredients.filter((i) => !i.is_seasoning)).filter(
    (i) =>
      (filter === '全部' || (filter === '已選' ? quantities.has(i.id) : i.category === filter)) &&
      (q === '' || i.name.toLowerCase().includes(q)),
  )

  function toggle(id: string) {
    update({
      lines: quantities.has(id)
        ? draft.lines.filter((l) => l.ingredientId !== id)
        : [...draft.lines, { ingredientId: id, quantity: '' }],
    })
  }

  function setQuantity(id: string, quantity: string) {
    update({ lines: draft.lines.map((l) => (l.ingredientId === id ? { ...l, quantity } : l)) })
  }

  const createName = newIngredientName(query, ingredients)
  if (creating) {
    return (
      <IngredientForm
        initial={{ name: createName ?? '' }}
        backLabel="返回選擇主要食材"
        onCancel={() => setCreating(false)}
        onDone={(saved) => {
          update(selectCreated(draft, saved))
          setCreating(false)
          // 只列出剛新增的這項，方便直接填數量
          setFilter('全部')
          setQuery(saved.is_seasoning ? '' : saved.name)
        }}
      />
    )
  }

  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader
        title="選擇主要食材"
        onBack={back}
        backLabel="返回食譜編輯"
        right={<span className="pr-3 text-[13px] text-muted">已選 {draft.lines.length} 項</span>}
      />
      <div className="mx-5 mt-2">
        <SearchInput value={query} onChange={setQuery} placeholder="搜尋食材" />
      </div>
      <div className="mt-1">
        <FilterChips options={FILTERS} value={filter} onChange={setFilter} label="篩選" />
      </div>

      <div className="mx-5 mt-2 flex-1 pb-6">
        {visible.length === 0 ? (
          <InlineStatus kind="empty" title={filter === '已選' ? '還沒有選任何食材' : '沒有符合的食材'} detail={createName ? '可以直接新增這個品項。' : undefined} />
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
            {visible.map((ingredient) => {
              const quantity = quantities.get(ingredient.id)
              const have = stock.get(ingredient.id) ?? 0
              return (
                <PickerRow
                  key={ingredient.id}
                  name={ingredient.name}
                  checked={quantity !== undefined}
                  onToggle={() => toggle(ingredient.id)}
                  aside={
                    have > 0 ? (
                      <span className="text-muted">
                        庫存 {formatQuantity(have)} {ingredient.unit}
                      </span>
                    ) : (
                      <span className="font-medium text-danger-ink">庫存 0</span>
                    )
                  }
                >
                  {quantity !== undefined && (
                    <div className="flex items-center gap-2">
                      <span className="flex-1 text-[13px] text-muted">需要數量</span>
                      <QuantityStepper
                        size="sm"
                        label={`${ingredient.name}數量`}
                        value={quantity}
                        onChange={(v) => setQuantity(ingredient.id, v)}
                        step={quantityStep(ingredient.unit)}
                        unit={ingredient.unit}
                        invalid={parseQuantity(quantity) === null}
                      />
                    </div>
                  )}
                </PickerRow>
              )
            })}
          </ul>
        )}
        {createName && <NewIngredientButton name={createName} onClick={() => setCreating(true)} />}
      </div>

      <BottomBar>
        {invalidCount > 0 && (
          <p role="alert" className="text-[13px] text-danger-ink">
            還有 {invalidCount} 項沒填數量（要大於 0）
          </p>
        )}
        <Button onClick={back} disabled={invalidCount > 0}>
          完成（已選 {draft.lines.length} 項）
        </Button>
      </BottomBar>
    </div>
  )
}
