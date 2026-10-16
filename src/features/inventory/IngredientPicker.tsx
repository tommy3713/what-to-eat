import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { FilterChips } from '../../components/ui/FilterChips'
import { SearchInput } from '../../components/ui/SearchInput'
import { INGREDIENT_CATEGORIES, sortIngredients } from '../../lib/ingredient-categories'
import type { Ingredient } from './use-ingredients'

const ALL = '全部'
const FILTERS = [ALL, ...INGREDIENT_CATEGORIES] as const
type Filter = (typeof FILTERS)[number]

function isFilter(value: string): value is Filter {
  return (FILTERS as readonly string[]).includes(value)
}

type Props = {
  ingredients: Ingredient[]
  selectedId: string | null
  onSelect: (ingredient: Ingredient) => void
  /** 新增品項；帶入目前的搜尋字 */
  onAdd: (name: string) => void
}

function Chip({ ingredient, selected, onSelect }: { ingredient: Ingredient; selected: boolean; onSelect: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="flex h-12 items-center">
      <span
        className={clsx(
          'flex h-10 items-center rounded-full px-4 text-sm',
          selected ? 'bg-primary font-bold text-white' : 'border border-border bg-surface text-text',
        )}
      >
        {ingredient.name}
      </span>
    </button>
  )
}

/** 入庫 ①：從預設清單選品項；搜尋＋分類篩選，「全部」時依分類分組 */
export function IngredientPicker({ ingredients, selectedId, onSelect, onAdd }: Props) {
  const [query, setQuery] = useState('')
  // 已預選品項（例如從待買清單進來）時，先停在它的分類，不用捲很遠
  const [filter, setFilter] = useState<Filter>(() => {
    const category = ingredients.find((i) => i.id === selectedId)?.category
    return category && isFilter(category) ? category : ALL
  })

  const q = query.trim().toLowerCase()
  // 搜尋字和既有品項同名時不提供「新增這個名字」，避免建立重複品項
  const newName = q !== '' && !ingredients.some((i) => i.name.trim().toLowerCase() === q) ? query.trim() : ''
  const visible = sortIngredients(ingredients).filter(
    (i) => (filter === ALL || i.category === filter) && (q === '' || i.name.toLowerCase().includes(q)),
  )
  // 「全部」且沒有搜尋時才分組；其餘情況清單已經夠短
  const groups =
    filter === ALL && q === ''
      ? INGREDIENT_CATEGORIES.map((category) => ({
          category,
          items: visible.filter((i) => i.category === category),
        })).filter((g) => g.items.length > 0)
      : [{ category: null, items: visible }]

  const chips = (items: Ingredient[]) =>
    items.map((ingredient) => (
      <Chip
        key={ingredient.id}
        ingredient={ingredient}
        selected={ingredient.id === selectedId}
        onSelect={() => onSelect(ingredient)}
      />
    ))

  return (
    <div className="flex flex-col">
      <div className="mx-5">
        <SearchInput value={query} onChange={setQuery} placeholder="搜尋品項" />
      </div>
      <div className="mt-1">
        <FilterChips options={FILTERS} value={filter} onChange={setFilter} label="分類" />
      </div>

      <div role="radiogroup" aria-label="選品項" className="mx-5 mt-1 flex flex-col">
        {visible.length === 0 && (
          <p className="py-3 text-sm text-muted">{q === '' ? '這個分類還沒有品項' : '沒有符合的品項，可以直接新增'}</p>
        )}
        {groups.map((group) => (
          <div key={group.category ?? 'flat'} className="flex flex-col">
            {group.category && (
              <h3 className="mt-2 flex items-center gap-2">
                <span aria-hidden="true" className="h-3.5 w-1 rounded-sm bg-primary" />
                <span className="text-[13px] font-bold">{group.category}</span>
                <span className="text-xs text-muted">{group.items.length} 項</span>
              </h3>
            )}
            <div className="flex flex-wrap gap-x-2">{chips(group.items)}</div>
          </div>
        ))}
        <div className="flex flex-wrap">
          <button type="button" onClick={() => onAdd(newName)} className="flex h-12 items-center">
            <span className="flex h-10 items-center gap-1 rounded-full border border-dashed border-muted px-4 text-sm">
              <Plus aria-hidden="true" size={16} strokeWidth={2} />
              {newName === '' ? '新增品項' : `新增「${newName}」`}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
