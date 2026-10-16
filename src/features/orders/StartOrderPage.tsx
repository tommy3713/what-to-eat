import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { Button } from '../../components/ui/Button'
import type { CategoryFilterValue } from '../../components/ui/CategoryFilter'
import { ALL_CATEGORIES, CategoryFilter } from '../../components/ui/CategoryFilter'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { SearchInput } from '../../components/ui/SearchInput'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { countByCategory, groupByCategory } from '../../lib/categories'
import { sortForMenu } from '../../lib/makeable'
import type { OrderMode } from '../../lib/order-session'
import { buildMenuSnapshot } from '../../lib/order-session'
import { useRecipeRatings } from '../feedback/use-feedback'
import { matchesQuery } from '../recipes/recipe-status'
import { useRecipeStatuses } from '../recipes/use-recipe-statuses'
import { RecipePickCard } from './RecipePickCard'
import { openOrderErrorMessage, useLatestSession, useOpenOrder, useProfiles } from './use-orders'

const MODES = [
  { value: 'fixed', label: '我來決定菜單' },
  { value: 'pick', label: '讓家人點' },
] as const

const MODE_STORAGE_KEY = 'start-order-mode'

function loadMode(): OrderMode {
  try {
    return localStorage.getItem(MODE_STORAGE_KEY) === 'fixed' ? 'fixed' : 'pick'
  } catch {
    return 'pick'
  }
}

function saveMode(mode: OrderMode) {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode)
  } catch {
    // 無痕模式等情況存不了，下次就用預設值
  }
}

/** /chef/start：選模式；fixed 時勾選今日主菜單；通知家人（SPEC §5.6） */
export function StartOrderPage() {
  const navigate = useNavigate()
  const statuses = useRecipeStatuses()
  const latest = useLatestSession()
  const profiles = useProfiles()
  const openOrder = useOpenOrder()

  const [mode, setMode] = useState<OrderMode>(loadMode)
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilterValue>(ALL_CATEGORIES)
  const [confirming, setConfirming] = useState(false)

  const active = useMemo(() => sortForMenu(statuses.all.filter((r) => r.is_active)), [statuses.all])
  const ratings = useRecipeRatings(active.map((r) => r.id))
  const q = query.trim().toLowerCase()
  const visible = active.filter((r) => (category === ALL_CATEGORIES || r.category === category) && matchesQuery(r, q))
  const pickedRecipes = active.filter((r) => picked.has(r.id))
  const dinerCount = profiles.data?.dinerCount ?? 0
  const hasOpenSession = Boolean(latest.data && !latest.data.closed_at)

  function changeMode(next: OrderMode) {
    setMode(next)
    saveMode(next)
  }

  function toggle(id: string) {
    setPicked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function open() {
    setConfirming(false)
    const menu = buildMenuSnapshot(active, mode === 'fixed' ? new Set(pickedRecipes.map((r) => r.id)) : null)
    openOrder.mutate(
      { mode, menu },
      { onSuccess: (result) => navigate('/chef/orders', { state: { notified: result.sent } }) },
    )
  }

  const canOpen = active.length > 0 && (mode === 'pick' || pickedRecipes.length > 0)
  const loading = statuses.isPending || latest.isPending
  const error = statuses.isError || latest.isError

  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader title="請家人點餐" to="/chef" backLabel="返回首頁" />
      <div className="mx-5 mt-3">
        <SegmentedControl options={MODES} value={mode} onChange={changeMode} label="開單模式" />
      </div>
      <p className="mx-5 mt-2.5 text-[13px] leading-normal text-muted">
        {mode === 'fixed'
          ? '你選的是今天的主菜單，家人收到後仍可從其他菜加點。'
          : `家人會從所有啟用中的食譜（${active.length} 道）裡點，食材不足的也能點。`}
      </p>

      {loading ? (
        <InlineStatus kind="loading" />
      ) : error ? (
        <InlineStatus kind="error" message="讀取食譜失敗。" onRetry={statuses.refetch} />
      ) : active.length === 0 ? (
        <InlineStatus kind="empty" title="還沒有啟用中的食譜" detail="先到「食譜」新增菜色，才能請家人點餐。" />
      ) : (
        <>
          <div className="mx-5 mt-3">
            <SearchInput value={query} onChange={setQuery} placeholder="搜尋菜名或食材" />
          </div>
          <div className="mt-1.5">
            <CategoryFilter
              value={category}
              onChange={setCategory}
              selectedCounts={mode === 'fixed' ? countByCategory(pickedRecipes) : undefined}
            />
          </div>
          <div className="mx-5 mt-2 flex items-baseline justify-between">
            <h2 className="text-base font-bold">{mode === 'fixed' ? '今天做哪些？' : '家人會看到的菜單'}</h2>
            {mode === 'fixed' && <span className="text-[13px] font-bold text-primary">已選 {pickedRecipes.length} 道</span>}
          </div>
          <div className="mx-5 mt-1 flex flex-1 flex-col gap-2.5 pb-4">
            {visible.length === 0 ? (
              <InlineStatus kind="empty" title={query === '' ? '這個分類目前沒有菜' : '沒有符合的菜'} />
            ) : (
              groupByCategory(visible).map((group) => (
                <section key={group.category} className="flex flex-col gap-2.5">
                  <h3 className="mt-1.5 flex items-center gap-2">
                    <span aria-hidden="true" className="h-4 w-1 rounded-sm bg-primary" />
                    <span className="text-[15px] font-bold">{group.category}</span>
                    <span className="text-[13px] text-muted">{group.items.length} 道</span>
                  </h3>
                  {group.items.map((recipe) => (
                    <RecipePickCard
                      key={recipe.id}
                      recipe={recipe}
                      rating={ratings.data?.get(recipe.id)}
                      selected={mode === 'fixed' ? picked.has(recipe.id) : undefined}
                      onToggle={() => toggle(recipe.id)}
                    />
                  ))}
                </section>
              ))
            )}
          </div>
        </>
      )}

      <BottomBar>
        {openOrder.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            {openOrderErrorMessage(openOrder.error)}
          </p>
        )}
        <Button
          variant="accent"
          disabled={!canOpen}
          loading={openOrder.isPending}
          onClick={() => (hasOpenSession ? setConfirming(true) : open())}
          className="min-h-14 rounded-2xl text-[17px]"
        >
          {openOrder.isPending
            ? '通知中…'
            : mode === 'fixed'
              ? `通知家人今日菜單（${pickedRecipes.length} 道）`
              : '通知家人點餐'}
        </Button>
        <p className="text-center text-xs text-muted">
          {dinerCount === 0 ? '還沒有家人帳號，不會發出通知' : `會通知 ${dinerCount} 位家人`}
          {mode === 'fixed' ? '・缺料的菜會進待買清單' : ''}
        </p>
      </BottomBar>

      {confirming && (
        <BottomSheet title="目前有進行中的點餐單" subtitle="開新單會結束舊單。" onClose={() => setConfirming(false)}>
          <div className="mt-1 flex gap-2.5">
            <Button variant="outline" className="flex-1" onClick={() => setConfirming(false)}>
              取消
            </Button>
            <Button className="flex-[2]" onClick={open}>
              結束舊單，開新單
            </Button>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}
