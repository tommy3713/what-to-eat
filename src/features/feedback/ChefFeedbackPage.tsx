import { useState } from 'react'
import { Link } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { Button } from '../../components/ui/Button'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { useToday } from '../inventory/use-today'
import { useProfiles } from '../orders/use-orders'
import { useRecipes } from '../recipes/use-recipes'
import { FeedbackEntry } from './FeedbackEntry'
import type { FeedbackWithRating } from './use-feedback'
import { useAllFeedbacks, useMarkFeedbackDone } from './use-feedback'
import { useFeedbackRealtime } from './use-feedback-realtime'

type Tab = 'open' | 'done'
type Group = { recipeId: string; name: string; items: FeedbackWithRating[] }

/** 同一道菜的回饋合併；組的順序依最新一則回饋（輸入已是新的在前） */
function groupByRecipe(feedbacks: readonly FeedbackWithRating[]): Group[] {
  const groups = new Map<string, Group>()
  for (const f of feedbacks) {
    const group = groups.get(f.recipe_id) ?? { recipeId: f.recipe_id, name: f.recipe_name, items: [] }
    group.items.push(f)
    groups.set(f.recipe_id, group)
  }
  return [...groups.values()]
}

/** /chef/feedback：用餐回饋，分未處理／已處理（SPEC §5.11） */
export function ChefFeedbackPage() {
  useFeedbackRealtime()
  const today = useToday()
  const feedbacks = useAllFeedbacks()
  const recipes = useRecipes()
  const profiles = useProfiles()
  const markDone = useMarkFeedbackDone()
  const [tab, setTab] = useState<Tab>('open')

  const all = feedbacks.data ?? []
  const openCount = all.filter((f) => f.status === 'open').length
  const groups = groupByRecipe(all.filter((f) => f.status === tab))
  const activeIds = new Set((recipes.data ?? []).filter((r) => r.is_active).map((r) => r.id))

  const error = feedbacks.isError || recipes.isError || profiles.isError
  const loading = feedbacks.isPending || recipes.isPending || profiles.isPending

  return (
    <div className="flex min-h-dvh flex-col pb-[max(env(safe-area-inset-bottom),24px)] pt-safe-top">
      <BackHeader title="用餐回饋" to="/chef" backLabel="返回首頁" />
      <div className="mx-5 mt-2">
        <SegmentedControl
          label="回饋狀態"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'open', label: `未處理 ${openCount}` },
            { value: 'done', label: `已處理 ${all.length - openCount}` },
          ]}
        />
      </div>

      {markDone.isError && (
        <p role="alert" className="mx-5 mt-3 text-[13px] text-danger-ink">
          標記失敗，請再試一次。
        </p>
      )}

      <div className="mx-5 mt-3.5 flex flex-col gap-3">
        {error ? (
          <InlineStatus
            kind="error"
            message="讀取回饋失敗。"
            onRetry={() => {
              void feedbacks.refetch()
              void recipes.refetch()
              void profiles.refetch()
            }}
          />
        ) : loading ? (
          <InlineStatus kind="loading" />
        ) : groups.length === 0 ? (
          <InlineStatus kind="empty" title={tab === 'open' ? '沒有待處理的回饋' : '還沒有處理過的回饋'} />
        ) : (
          groups.map((group) => {
            const editable = activeIds.has(group.recipeId)
            return (
              <section key={group.recipeId} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
                <h2 className="flex items-baseline gap-2 text-lg font-bold">
                  {group.name}
                  {group.items.length > 1 && (
                    <span className="text-xs font-medium text-muted">{group.items.length} 則</span>
                  )}
                </h2>
                {group.items.map((f) => (
                  <FeedbackEntry
                    key={f.id}
                    content={f.content}
                    who={profiles.data?.names.get(f.diner_id) ?? '家人'}
                    score={f.score}
                    createdAt={f.created_at}
                    today={today}
                  />
                ))}
                <div className="flex gap-2">
                  {editable ? (
                    <Link
                      to={`/chef/recipes/${group.recipeId}`}
                      className="flex h-11 flex-1 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white active:bg-primary-pressed"
                    >
                      去修改食譜
                    </Link>
                  ) : (
                    <span className="flex h-11 flex-1 items-center justify-center rounded-xl bg-soft text-sm font-bold text-muted">
                      食譜已停用
                    </span>
                  )}
                  {tab === 'open' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      loading={markDone.isPending && markDone.variables.includes(group.items[0]?.id ?? '')}
                      onClick={() => markDone.mutate(group.items.map((f) => f.id))}
                    >
                      {group.items.length > 1 ? '全部標為已處理' : '標為已處理'}
                    </Button>
                  )}
                </div>
              </section>
            )
          })
        )}
      </div>
    </div>
  )
}
