import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { CategoryFilterValue } from '../../components/ui/CategoryFilter'
import { ALL_CATEGORIES, CategoryFilter } from '../../components/ui/CategoryFilter'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { SearchInput } from '../../components/ui/SearchInput'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { groupByCategory } from '../../lib/categories'
import { sortForMenu } from '../../lib/makeable'
import { useInventory } from '../inventory/use-inventory'
import { useToday } from '../inventory/use-today'
import { InactiveRecipes } from './InactiveRecipes'
import { RecipeCard } from './RecipeCard'
import type { RecipeWithStatus } from './recipe-status'
import { withStatus } from './recipe-status'
import { useRecipes } from './use-recipes'

type Availability = 'all' | 'makeable' | 'short'

const AVAILABILITY = [
  { value: 'all', label: '全部' },
  { value: 'makeable', label: '可做' },
  { value: 'short', label: '缺料' },
] as const

function matches(recipe: RecipeWithStatus, query: string): boolean {
  if (query === '') return true
  const haystack = [recipe.name, recipe.description ?? '', ...recipe.lines.map((l) => l.ingredient.name)]
  return haystack.some((text) => text.toLowerCase().includes(query))
}

/** /chef/recipes：可做／缺料、搜尋、分類篩選，依分類分組 */
export function RecipesPage() {
  const today = useToday()
  const recipes = useRecipes()
  const inventory = useInventory()
  const [availability, setAvailability] = useState<Availability>('all')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilterValue>(ALL_CATEGORIES)

  const active = useMemo(
    () =>
      sortForMenu(
        (recipes.data ?? []).filter((r) => r.is_active).map((r) => withStatus(r, inventory.data ?? [], today)),
      ),
    [recipes.data, inventory.data, today],
  )
  const inactive = (recipes.data ?? []).filter((r) => !r.is_active)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return active.filter(
      (r) =>
        (availability === 'all' || (availability === 'short') === r.short) &&
        (category === ALL_CATEGORIES || r.category === category) &&
        matches(r, q),
    )
  }, [active, availability, category, query])

  const makeableCount = active.filter((r) => !r.short).length
  const loading = recipes.isPending || inventory.isPending
  const error = recipes.isError || inventory.isError

  return (
    <div className="pb-24">
      <header className="flex items-baseline justify-between px-5 pt-7">
        <h1 className="text-[26px] font-bold">食譜</h1>
        {!loading && !error && active.length > 0 && (
          <span className="text-[13px] text-muted">
            現在可做 {makeableCount}／{active.length} 道
          </span>
        )}
      </header>

      <div className="mx-5 mt-3.5">
        <SegmentedControl options={AVAILABILITY} value={availability} onChange={setAvailability} label="可做狀態" />
      </div>
      <div className="mx-5 mt-3">
        <SearchInput value={query} onChange={setQuery} placeholder="搜尋菜名或食材" />
      </div>
      <div className="mt-1.5">
        <CategoryFilter value={category} onChange={setCategory} />
      </div>

      <div className="mx-5 mt-2">
        {loading ? (
          <InlineStatus kind="loading" />
        ) : error ? (
          <InlineStatus
            kind="error"
            message="讀取食譜失敗。"
            onRetry={() => {
              void recipes.refetch()
              void inventory.refetch()
            }}
          />
        ) : active.length === 0 ? (
          <InlineStatus kind="empty" title="還沒有食譜" detail="按右下角「新增食譜」開始。" />
        ) : visible.length === 0 ? (
          <InlineStatus
            kind="empty"
            title={category !== ALL_CATEGORIES && query === '' && availability === 'all' ? '這個分類目前沒有菜' : '沒有符合的食譜'}
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {groupByCategory(visible).map((group) => (
              <section key={group.category} className="flex flex-col gap-2.5">
                <h2 className="mt-1.5 flex items-center gap-2">
                  <span aria-hidden="true" className="h-4 w-1 rounded-sm bg-primary" />
                  <span className="text-[15px] font-bold">{group.category}</span>
                  <span className="text-[13px] text-muted">{group.items.length} 道</span>
                </h2>
                {group.items.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </section>
            ))}
          </div>
        )}

        {!loading && !error && inactive.length > 0 && <InactiveRecipes recipes={inactive} />}
      </div>

      <Link
        to="/chef/recipes/new"
        className="fixed bottom-[calc(max(env(safe-area-inset-bottom),16px)_+_68px)] right-5 flex h-[52px] items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-bold text-white shadow-[0_6px_16px_rgba(0,0,0,0.25)] shadow-text/25 active:bg-primary-pressed"
      >
        <Plus aria-hidden="true" size={20} strokeWidth={2} />
        新增食譜
      </Link>
    </div>
  )
}
