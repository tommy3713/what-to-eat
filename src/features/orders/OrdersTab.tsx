import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { APP_TIME_ZONE } from '../../lib/constants'
import { formatClock } from '../../lib/date'
import type { MenuEntry } from '../../lib/order-session'
import { CancelOrderButton } from './CancelOrderButton'
import { ConfirmMenuSheet } from './ConfirmMenuSheet'
import { CookSheet } from './CookSheet'
import { CookedBadge, OrderDishCard } from './OrderDishCard'
import { RepliesCard } from './RepliesCard'
import type { OrderOverview } from './use-order-overview'

const STATUS_CHIP = 'rounded-full px-2.5 py-[3px] text-xs'

/** 「訂單」分頁：確認前列出候選菜；確認後列出最終菜單（做好了）與「這次不做」（SPEC §5.8） */
export function OrdersTab({ overview }: { overview: OrderOverview }) {
  const [confirming, setConfirming] = useState(false)
  const [cooking, setCooking] = useState<string | null>(null)
  const { session } = overview

  if (!session) {
    return (
      <div className="mx-5 mt-4 flex flex-col items-center gap-3">
        <InlineStatus kind="empty" title="還沒有點餐單" detail="到首頁按「請家人點餐」開始。" />
        <Link to="/chef/start" className="flex min-h-[44px] items-center text-[15px] font-bold underline">
          請家人點餐 →
        </Link>
      </div>
    )
  }

  const detailFor = (entry: MenuEntry) => {
    const names = overview.dinerNames(entry.recipe_id)
    return { count: names.length, detail: names.length > 0 ? names.join('、') : undefined }
  }

  // 確認後 ------------------------------------------------------------
  if (session.closed_at) {
    if (!session.final_menu) {
      return <InlineStatus kind="empty" title="這張單已結束" detail="開新單時自動結束，沒有確認菜單。" />
    }
    const finalIds = new Set(session.final_menu)
    const finals = session.menu.filter((m) => finalIds.has(m.recipe_id))
    const dropped = overview.candidates.filter((m) => !finalIds.has(m.recipe_id))
    const cookingRecipe = cooking ? overview.statuses.byId.get(cooking) : undefined

    return (
      <>
        <div className="mx-5 mt-3 flex items-center gap-2.5 text-sm text-muted">
          <span className={`${STATUS_CHIP} bg-primary-tint font-bold text-primary`}>
            已確認・{formatClock(session.closed_at, APP_TIME_ZONE)}
          </span>
          <span>今天做 {finals.length} 道</span>
        </div>
        <div className="mx-5 mt-3.5 flex flex-col gap-2.5">
          {finals.map((entry) => {
            const done = overview.cookedIds.has(entry.recipe_id)
            const canCook = overview.statuses.byId.has(entry.recipe_id)
            return (
              <OrderDishCard
                key={entry.recipe_id}
                recipeId={entry.recipe_id}
                name={entry.name}
                {...detailFor(entry)}
                missing={done ? null : overview.missingNames(entry)}
                action={
                  done ? (
                    <CookedBadge />
                  ) : (
                    <Button size="sm" disabled={!canCook} onClick={() => setCooking(entry.recipe_id)}>
                      做好了
                    </Button>
                  )
                }
              />
            )
          })}
        </div>
        {dropped.length > 0 && (
          <>
            <h2 className="mx-5 mt-[18px] text-sm font-bold text-muted">這次不做</h2>
            <div className="mx-5 mt-2 flex flex-col gap-2.5">
              {dropped.map((entry) => {
                const { count, detail } = detailFor(entry)
                return (
                  <OrderDishCard
                    key={entry.recipe_id}
                    recipeId={entry.recipe_id}
                    name={entry.name}
                    count={count}
                    detail={entry.chef_pick ? '你原本決定的' : `${detail ?? ''}・家人會看到「這次沒做」`}
                    muted
                  />
                )
              })}
            </div>
          </>
        )}
        <p className="mx-5 mt-4 text-[13px] text-muted">
          點菜名可以看食譜。點「做好了」會先預填要扣的食材，確認後才扣庫存。
        </p>
        {/* 只要有一道做好了就不能取消（資料庫 cancel_order 也會擋） */}
        {overview.cookedIds.size === 0 && <CancelOrderButton sessionId={session.id} />}
        {cookingRecipe && (
          <CookSheet
            sessionId={session.id}
            recipe={cookingRecipe}
            inventory={overview.statuses.inventory}
            today={overview.statuses.today}
            onClose={() => setCooking(null)}
          />
        )}
      </>
    )
  }

  // 確認前 ------------------------------------------------------------
  const opened = formatClock(session.opened_at, APP_TIME_ZONE)
  const chefPicks = overview.candidates.filter((m) => m.chef_pick)
  const ordered = overview.candidates.filter((m) => !m.chef_pick)

  return (
    <>
      <div className="mx-5 mt-3 flex items-center gap-2.5 text-sm text-muted">
        <span className={`${STATUS_CHIP} bg-ok-soft font-medium text-ok-ink`}>開放中</span>
        <span>
          {session.mode === 'fixed'
            ? `${opened} 通知・你決定 ${chefPicks.length} 道・加點 ${overview.portionTotal} 份`
            : `${opened} 開單・${overview.dinerTotal} 人已點・共 ${overview.portionTotal} 份`}
        </span>
      </div>

      <RepliesCard replies={overview.replies} mode={session.mode} nameOf={overview.dinerName} />

      {session.mode === 'fixed' && (
        <div className="mx-5 mt-3.5 flex flex-col gap-2.5">
          {chefPicks.map((entry) => (
            <OrderDishCard
              key={entry.recipe_id}
              recipeId={entry.recipe_id}
              name={entry.name}
              missing={overview.missingNames(entry)}
            />
          ))}
        </div>
      )}
      {session.mode === 'fixed' && <h2 className="mx-5 mt-[18px] text-sm font-bold">家人加點</h2>}

      <div className={`mx-5 flex flex-col gap-2.5 ${session.mode === 'fixed' ? 'mt-2' : 'mt-3.5'}`}>
        {ordered.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-5 text-center text-sm text-muted">
            {session.mode === 'fixed' ? '還沒有人加點' : '還沒有人點餐，點了會馬上出現在這裡'}
          </p>
        ) : (
          ordered.map((entry) => (
            <OrderDishCard
              key={entry.recipe_id}
              recipeId={entry.recipe_id}
              name={entry.name}
              {...detailFor(entry)}
              missing={overview.missingNames(entry)}
            />
          ))
        )}
      </div>

      <p className="mx-5 mt-4 text-[13px] text-muted">
        {session.mode === 'pick' ? '還沒確認，這些是候選菜。' : ''}
        不用等所有人回覆，隨時可以按「確認今日菜單」，確認後才能按「做好了」。
      </p>

      <div className="sticky bottom-[calc(max(env(safe-area-inset-bottom),16px)+52px)] mt-3 bg-bg px-5 py-3">
        <Button disabled={overview.candidates.length === 0} onClick={() => setConfirming(true)}>
          確認今日菜單
        </Button>
      </div>
      {confirming && <ConfirmMenuSheet overview={overview} onClose={() => setConfirming(false)} />}
    </>
  )
}
