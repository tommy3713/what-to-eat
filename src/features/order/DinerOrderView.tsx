import { useState } from 'react'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import type { CategoryFilterValue } from '../../components/ui/CategoryFilter'
import { ALL_CATEGORIES, CategoryFilter } from '../../components/ui/CategoryFilter'
import { countByCategory, groupByCategory } from '../../lib/categories'
import { APP_TIME_ZONE } from '../../lib/constants'
import { formatClock } from '../../lib/date'
import type { OrderItem, OrderSession } from '../orders/use-orders'
import { useSetMyOrder } from '../orders/use-orders'
import { RatingText } from '../feedback/RatingText'
import { useRecipeRatings } from '../feedback/use-feedback'
import { DinerDishCard } from './DinerDishCard'

type Props = {
  session: OrderSession
  items: readonly OrderItem[]
  names: ReadonlyMap<string, string>
  me: string
  /** 送出成功後（回到等待畫面） */
  onSubmitted: () => void
  /** 從等待畫面進來修改時才有：不改直接返回 */
  onCancelEdit?: () => void
}

function errorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null
  if (code === '42501') return '點餐已經結束了，不能再改。'
  return '送出失敗，請再試一次。'
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((id) => b.has(id))
}

/** 進行中的單：pick＝從菜單多選；fixed＝主菜單唯讀＋加點區（SPEC §5.7） */
export function DinerOrderView({ session, items, names, me, onSubmitted, onCancelEdit }: Props) {
  const setMyOrder = useSetMyOrder()
  const ratings = useRecipeRatings(session.menu.map((m) => m.recipe_id))
  const [category, setCategory] = useState<CategoryFilterValue>(ALL_CATEGORIES)
  /** null＝跟著伺服器上的點餐；使用者動過才有自己的草稿 */
  const [draft, setDraft] = useState<ReadonlySet<string> | null>(null)

  const fixed = session.mode === 'fixed'
  const mine = new Set(items.filter((i) => i.diner_id === me).map((i) => i.recipe_id))
  const selected = draft ?? mine
  const choices = session.menu.filter((m) => !m.chef_pick)
  const chefPicks = session.menu.filter((m) => m.chef_pick)
  const selectedEntries = choices.filter((m) => selected.has(m.recipe_id))
  const visible = choices.filter((m) => category === ALL_CATEGORIES || m.category === category)
  const submitted = mine.size > 0
  const changed = !sameSet(selected, mine)

  function othersFor(recipeId: string): string[] {
    const ids = new Set(items.filter((i) => i.recipe_id === recipeId && i.diner_id !== me).map((i) => i.diner_id))
    return [...ids].map((id) => names.get(id) ?? '家人')
  }

  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setDraft(next)
  }

  function submit() {
    const next = choices.map((m) => m.recipe_id).filter((id) => selected.has(id))
    setMyOrder.mutate(
      { sessionId: session.id, dinerId: me, current: [...mine], next },
      {
        onSuccess: () => {
          setDraft(null)
          onSubmitted()
        },
      },
    )
  }

  const opened = formatClock(session.opened_at, APP_TIME_ZONE)
  const count = selectedEntries.length
  const label = fixed
    ? `${submitted ? '更新' : '送出'}加點（已加 ${count} 道）`
    : `${submitted ? '更新' : '送出'}點餐（已選 ${count} 道）`

  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      {onCancelEdit && <BackHeader title="" onBack={onCancelEdit} backLabel="返回" />}
      <header className={`flex flex-col gap-1.5 px-5 ${onCancelEdit ? 'pt-1' : 'pt-11'}`}>
        <h1 className="text-[28px] font-bold">{fixed ? '今天吃這些' : '這餐想吃什麼？'}</h1>
        <div className="flex items-center gap-2 text-sm text-muted">
          {fixed ? (
            <span className="rounded-full bg-primary-tint px-2.5 py-[3px] text-xs font-bold text-primary">廚師決定</span>
          ) : submitted ? (
            <span className="rounded-full bg-ok-soft px-2.5 py-[3px] text-xs font-bold text-ok-ink">已送出</span>
          ) : (
            <span className="rounded-full bg-soft px-2.5 py-[3px] text-xs font-bold text-muted">還沒點</span>
          )}
          <span>{fixed ? `${opened} 公布・結束前都能加點` : `${opened} 開單・可多選，結束前都能改`}</span>
        </div>
      </header>

      {fixed && (
        <div className="mx-5 mt-[18px] flex flex-col gap-3">
          {chefPicks.map((entry) => (
            <div key={entry.recipe_id} className="flex flex-col gap-1 rounded-[18px] border border-border bg-surface p-4">
              <span className="text-xl font-bold">{entry.name}</span>
              {entry.description && <span className="text-sm text-muted">{entry.description}</span>}
              <span className="text-[13px]">
                <RatingText summary={ratings.data?.get(entry.recipe_id)} />
              </span>
            </div>
          ))}
        </div>
      )}

      {fixed && (
        <div className="mx-5 mt-[22px] flex items-baseline justify-between">
          <h2 className="text-base font-bold">想多吃點？可以加點</h2>
          <span className="text-[13px] text-muted">已加點 {count} 道</span>
        </div>
      )}

      {choices.length > 0 && (
        <div className={fixed ? 'mt-2' : 'mt-4'}>
          <CategoryFilter value={category} onChange={setCategory} selectedCounts={countByCategory(selectedEntries)} />
        </div>
      )}

      <div className="mx-5 mt-2 flex flex-1 flex-col gap-3 pb-4">
        {choices.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">沒有其他菜可以加點。</p>
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-[15px] font-bold">這個分類目前沒有菜</p>
        ) : (
          groupByCategory(visible).map((group) => (
            <section key={group.category} className="flex flex-col gap-3">
              <h3 className="mt-1.5 flex items-center gap-2">
                <span aria-hidden="true" className="h-4 w-1 rounded-sm bg-primary" />
                <span className="text-[15px] font-bold">{group.category}</span>
                <span className="text-[13px] text-muted">{group.items.length} 道</span>
              </h3>
              {group.items.map((entry) => (
                <DinerDishCard
                  key={entry.recipe_id}
                  entry={entry}
                  rating={ratings.data?.get(entry.recipe_id)}
                  selected={selected.has(entry.recipe_id)}
                  onToggle={() => toggle(entry.recipe_id)}
                  others={othersFor(entry.recipe_id)}
                  showShort={!fixed}
                />
              ))}
            </section>
          ))
        )}
      </div>

      {choices.length > 0 && (
        <BottomBar>
          {setMyOrder.isError && (
            <p role="alert" className="text-[13px] text-danger-ink">
              {errorMessage(setMyOrder.error)}
            </p>
          )}
          <Button
            className="min-h-14 rounded-2xl text-[17px]"
            disabled={!changed}
            loading={setMyOrder.isPending}
            onClick={submit}
          >
            {setMyOrder.isPending ? '送出中…' : label}
          </Button>
        </BottomBar>
      )}
    </div>
  )
}
