import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { eatenRecipeIds } from '../../lib/order-session'
import type { OrderItem, OrderSession } from '../orders/use-orders'

/** 單結束後：「今日菜單確定了」＋最終菜單＋自己點了但沒做的菜（SPEC §5.7） */
export function DinerClosedView({ session, items, me }: { session: OrderSession; items: readonly OrderItem[]; me: string }) {
  const finalIds = new Set(session.final_menu ?? [])
  const finals = session.menu.filter((m) => finalIds.has(m.recipe_id))
  const mine = new Set(items.filter((i) => i.diner_id === me).map((i) => i.recipe_id))
  const canReview = eatenRecipeIds(session.final_menu, session.menu, mine).length > 0
  const notMade = session.menu.filter(
    (m) => !finalIds.has(m.recipe_id) && items.some((i) => i.diner_id === me && i.recipe_id === m.recipe_id),
  )

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-safe-top">
      <div className="mt-[90px] flex flex-col items-center gap-3.5 text-center">
        <span aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-full bg-ok-soft text-ok-ink">
          <Check size={48} strokeWidth={2} />
        </span>
        {session.final_menu ? (
          <>
            <h1 className="mt-3.5 text-[28px] font-bold">今日菜單確定了</h1>
            <p className="text-base leading-relaxed text-muted">
              廚師決定今天做這 {finals.length} 道，再等一下就能開動。
            </p>
          </>
        ) : (
          <h1 className="mt-3.5 text-[28px] font-bold">這次點餐結束了</h1>
        )}
      </div>

      {finals.length > 0 && (
        <div className="mt-9 flex flex-col gap-3 rounded-[18px] border border-border bg-surface px-5 py-[18px]">
          <span className="text-[13px] font-bold text-muted">今天吃</span>
          <ul className="flex flex-col gap-3">
            {finals.map((entry) => (
              <li key={entry.recipe_id} className="flex items-center gap-2.5 border-t border-divider pt-3 first:border-t-0 first:pt-0">
                <Check aria-hidden="true" size={20} strokeWidth={2.2} />
                <span className="text-[17px] font-bold">{entry.name}</span>
              </li>
            ))}
          </ul>
          {notMade.length > 0 && (
            <p className="border-t border-divider pt-3 text-sm leading-normal text-muted">
              你點的{notMade.map((m) => `「${m.name}」`).join('、')}這次沒做，下次再點吧。
            </p>
          )}
        </div>
      )}

      {canReview && (
        <div className="mt-5 flex flex-col gap-3 rounded-[18px] border border-border bg-surface px-5 py-[18px]">
          <span className="text-[17px] font-bold">吃完了嗎？</span>
          <span className="text-sm leading-relaxed text-muted">打個分數，或告訴廚師哪裡可以調整，例如多加一顆蛋。</span>
          <Link
            to="/feedback"
            className="flex h-[52px] items-center justify-center rounded-[14px] bg-primary text-base font-bold text-white active:bg-primary-pressed"
          >
            留下回饋
          </Link>
        </div>
      )}

      <p className="mt-3 text-center text-[13px] leading-relaxed text-muted">下次廚師開單時，手機會再通知你。</p>
    </main>
  )
}
