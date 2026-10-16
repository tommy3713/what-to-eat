import { Link } from 'react-router'
import { APP_TIME_ZONE } from '../../lib/constants'
import { formatClock } from '../../lib/date'
import type { OrderOverview } from '../orders/use-order-overview'

/** 首頁「進行中的點餐單」摘要：誰點了什麼、待買幾項（只在單開放中顯示） */
export function OpenOrderSummary({ overview }: { overview: OrderOverview }) {
  const { session } = overview
  if (!session || session.closed_at) return null

  const fixed = session.mode === 'fixed'
  const chefPicks = overview.candidates.filter((m) => m.chef_pick).length

  return (
    <section className="mx-5 mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold">進行中的點餐單</h2>
        <span className="rounded-full bg-ok-soft px-2.5 py-[3px] text-xs font-medium text-ok-ink">
          開放中・{formatClock(session.opened_at, APP_TIME_ZONE)} 開單
        </span>
      </div>
      <p className="text-sm text-muted">
        {fixed
          ? `你決定 ${chefPicks} 道・家人加點 ${overview.portionTotal} 份`
          : overview.portionTotal === 0
            ? '還沒有人點餐'
            : `${overview.dinerTotal} 人已點・共 ${overview.portionTotal} 份`}
      </p>
      {overview.candidates.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {overview.candidates.map((entry) => {
            const count = overview.diners.get(entry.recipe_id)?.length ?? 0
            return (
              <li key={entry.recipe_id} className="rounded-lg bg-chip px-2.5 py-[5px] text-[13px]">
                {entry.name}
                {count > 0 && ` ×${count}`}
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/chef/orders" className="inline-flex min-h-[44px] items-center text-sm font-bold underline">
        查看訂單{overview.shopping.length > 0 ? `・待買 ${overview.shopping.length} 項` : ''} →
      </Link>
    </section>
  )
}
