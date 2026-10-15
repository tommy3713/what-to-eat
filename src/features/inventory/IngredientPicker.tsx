import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { sortIngredients } from '../../lib/ingredient-categories'
import type { Ingredient } from './use-ingredients'

type Props = {
  ingredients: Ingredient[]
  selectedId: string | null
  onSelect: (ingredient: Ingredient) => void
  onAdd: () => void
}

/** 入庫 ①：從預設清單選品項 */
export function IngredientPicker({ ingredients, selectedId, onSelect, onAdd }: Props) {
  return (
    <div role="radiogroup" aria-label="選品項" className="flex flex-wrap gap-x-2">
      {sortIngredients(ingredients).map((ingredient) => {
        const selected = ingredient.id === selectedId
        return (
          <button
            key={ingredient.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(ingredient)}
            className="flex h-12 items-center"
          >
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
      })}
      <button type="button" onClick={onAdd} className="flex h-12 items-center">
        <span className="flex h-10 items-center gap-1 rounded-full border border-dashed border-muted px-4 text-sm">
          <Plus aria-hidden="true" size={16} strokeWidth={2} />
          新增品項
        </span>
      </button>
    </div>
  )
}
