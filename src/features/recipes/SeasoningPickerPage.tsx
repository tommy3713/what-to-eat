import { useMemo, useState } from 'react'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { FilterChips } from '../../components/ui/FilterChips'
import { IngredientForm } from '../inventory/IngredientForm'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { SearchInput } from '../../components/ui/SearchInput'
import { validStockByIngredient } from '../../lib/makeable'
import { NewIngredientButton } from './NewIngredientButton'
import { PickerRow } from './PickerRow'
import { newIngredientName, selectCreated, useRecipeDraft } from './recipe-draft'
import { usePickerBack } from './use-picker-back'

const FILTERS = ['全部', '已選'] as const
type Filter = (typeof FILTERS)[number]

/** /chef/recipes/:id/seasonings：調味料選擇頁（只勾選，不填數量） */
export function SeasoningPickerPage() {
  const { draft, update, ingredients, inventory, today } = useRecipeDraft()
  const back = usePickerBack()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('全部')
  const [creating, setCreating] = useState(false)

  const stock = useMemo(() => validStockByIngredient(inventory, today), [inventory, today])
  const selected = new Set(draft.seasoningIds)

  const q = query.trim().toLowerCase()
  const visible = ingredients
    .filter((i) => i.is_seasoning)
    .filter((i) => (filter === '全部' || selected.has(i.id)) && (q === '' || i.name.toLowerCase().includes(q)))

  function toggle(id: string) {
    update({
      seasoningIds: selected.has(id) ? draft.seasoningIds.filter((s) => s !== id) : [...draft.seasoningIds, id],
    })
  }

  const createName = newIngredientName(query, ingredients)
  if (creating) {
    return (
      <IngredientForm
        initial={{ name: createName ?? '', seasoning: true }}
        backLabel="返回選擇調味料"
        onCancel={() => setCreating(false)}
        onDone={(saved) => {
          update(selectCreated(draft, saved))
          setCreating(false)
          setFilter('全部')
          setQuery(saved.is_seasoning ? saved.name : '')
        }}
      />
    )
  }

  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader
        title="選擇調味料"
        onBack={back}
        backLabel="返回食譜編輯"
        right={<span className="pr-3 text-[13px] text-muted">已選 {draft.seasoningIds.length} 項</span>}
      />
      <div className="mx-5 mt-2">
        <SearchInput value={query} onChange={setQuery} placeholder="搜尋調味料" />
      </div>
      <div className="mt-1">
        <FilterChips options={FILTERS} value={filter} onChange={setFilter} label="篩選" />
      </div>

      <div className="mx-5 mt-2 flex-1 pb-6">
        {visible.length === 0 ? (
          <InlineStatus kind="empty" title={filter === '已選' ? '還沒有選任何調味料' : '沒有符合的調味料'} detail={createName ? '可以直接新增這個品項。' : undefined} />
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
            {visible.map((seasoning) => (
              <PickerRow
                key={seasoning.id}
                name={seasoning.name}
                checked={selected.has(seasoning.id)}
                onToggle={() => toggle(seasoning.id)}
                aside={
                  (stock.get(seasoning.id) ?? 0) > 0 ? (
                    <span className="font-medium text-ok-ink">冰箱有</span>
                  ) : (
                    <span className="font-medium text-danger-ink">冰箱沒有</span>
                  )
                }
              />
            ))}
          </ul>
        )}
        {createName && <NewIngredientButton name={createName} onClick={() => setCreating(true)} />}
      </div>

      <BottomBar>
        <Button onClick={back}>完成（已選 {draft.seasoningIds.length} 項）</Button>
      </BottomBar>
    </div>
  )
}
