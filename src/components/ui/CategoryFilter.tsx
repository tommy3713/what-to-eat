import clsx from 'clsx'
import type { RecipeCategory } from '../../lib/categories'
import { RECIPE_CATEGORIES } from '../../lib/categories'

export const ALL_CATEGORIES = '全部'
export type CategoryFilterValue = typeof ALL_CATEGORIES | RecipeCategory

type Props = {
  value: CategoryFilterValue
  onChange: (value: CategoryFilterValue) => void
  /** 各分類「已選」數量徽章（0 不顯示）；不傳就不顯示徽章 */
  selectedCounts?: Partial<Record<RecipeCategory, number>>
}

const OPTIONS: readonly CategoryFilterValue[] = [ALL_CATEGORIES, ...RECIPE_CATEGORIES]

/**
 * 菜色分類篩選列（SPEC §5.6.1）。所有列出菜色的畫面共用這個元件，不得各自實作。
 * 捲動時固定在頂端。篩選狀態只存在畫面，不持久化。
 */
export function CategoryFilter({ value, onChange, selectedCounts }: Props) {
  return (
    <div className="sticky top-safe-top z-10 bg-bg py-1">
      <div role="radiogroup" aria-label="分類" className="flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {OPTIONS.map((option) => {
          const selected = option === value
          const count = option === ALL_CATEGORIES ? 0 : (selectedCounts?.[option] ?? 0)
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={count > 0 ? `${option}，已選 ${count} 道` : option}
              onClick={() => onChange(option)}
              className="flex h-11 shrink-0 items-center"
            >
              <span
                className={clsx(
                  'flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm',
                  selected
                    ? 'border-primary bg-primary font-bold text-white'
                    : 'border-border bg-surface font-medium text-text',
                )}
              >
                {option}
                {count > 0 && (
                  <span
                    aria-hidden="true"
                    className={clsx(
                      'flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold',
                      selected ? 'bg-surface text-primary' : 'bg-primary text-white',
                    )}
                  >
                    {count}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
