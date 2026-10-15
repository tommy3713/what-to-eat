import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FilterChips } from '../../components/ui/FilterChips'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { SearchInput } from '../../components/ui/SearchInput'
import { needsAction, sortByExpiry } from '../../lib/expiry'
import { INGREDIENT_CATEGORIES } from '../../lib/ingredient-categories'
import { InventoryList } from './InventoryList'
import { useInventory } from './use-inventory'
import { useToday } from './use-today'

const ALL = '全部'
const FILTERS = [ALL, ...INGREDIENT_CATEGORIES] as const
type Filter = (typeof FILTERS)[number]

/** /chef/inventory：搜尋、分類篩選、依到期狀態上色與排序 */
export function InventoryPage() {
  const today = useToday()
  const inventory = useInventory()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>(ALL)

  const sorted = useMemo(
    () => sortByExpiry((inventory.data ?? []).map((item) => ({ ...item, name: item.ingredient.name, expiresOn: item.expires_on }))),
    [inventory.data],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sorted.filter(
      (item) =>
        (filter === ALL || item.ingredient.category === filter) && (q === '' || item.name.toLowerCase().includes(q)),
    )
  }, [sorted, query, filter])

  const actionCount = sorted.filter((item) => needsAction(item.expires_on, today)).length

  return (
    <div className="pb-24">
      <header className="flex items-baseline justify-between px-5 pt-7">
        <h1 className="text-[26px] font-bold">冰箱</h1>
        {inventory.isSuccess && sorted.length > 0 && (
          <span className="text-[13px] text-muted">
            共 {sorted.length} 項{actionCount > 0 && `・${actionCount} 項需處理`}
          </span>
        )}
      </header>

      <div className="mx-5 mt-3.5">
        <SearchInput value={query} onChange={setQuery} placeholder="搜尋食材" />
      </div>
      <div className="mt-1.5">
        <FilterChips options={FILTERS} value={filter} onChange={setFilter} label="食材分類" />
      </div>

      <div className="mx-5 mt-2.5">
        {inventory.isPending ? (
          <InlineStatus kind="loading" />
        ) : inventory.isError ? (
          <InlineStatus kind="error" message="讀取冰箱失敗。" onRetry={() => void inventory.refetch()} />
        ) : sorted.length === 0 ? (
          <InlineStatus kind="empty" title="冰箱是空的" detail="按右下角「入庫」放東西進來。" />
        ) : visible.length === 0 ? (
          <InlineStatus kind="empty" title="沒有符合的食材" detail="換個關鍵字或分類看看。" />
        ) : (
          <InventoryList items={visible} today={today} />
        )}
      </div>

      <Link
        to="/chef/inventory/new"
        className="fixed bottom-[calc(max(env(safe-area-inset-bottom),16px)_+_68px)] right-5 flex h-[52px] items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-bold text-white shadow-[0_6px_16px_rgba(0,0,0,0.25)] shadow-text/25 active:bg-primary-pressed"
      >
        <Plus aria-hidden="true" size={20} strokeWidth={2} />
        入庫
      </Link>
    </div>
  )
}
