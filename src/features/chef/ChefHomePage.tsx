import { Bell } from 'lucide-react'
import { Link } from 'react-router'
import { formatHeaderDate } from '../../lib/date'
import { FeedbackHomeLink } from '../feedback/FeedbackHomeLink'
import { useOrderOverview } from '../orders/use-order-overview'
import { useOrderRealtime } from '../orders/use-order-realtime'
import { ExpiringSection } from './ExpiringSection'
import { OpenOrderSummary } from './OpenOrderSummary'

/** /chef 首頁：請家人點餐、進行中單的摘要、待處理回饋、快過期清單 */
export function ChefHomePage() {
  const overview = useOrderOverview()
  useOrderRealtime()
  const { today } = overview.statuses

  const active = overview.statuses.all.filter((r) => r.is_active)
  const makeable = active.filter((r) => !r.short).length
  const ready = !overview.statuses.isPending && !overview.statuses.isError

  return (
    <>
      <header className="flex flex-col gap-1 px-5 pt-7">
        <p className="text-sm text-muted">{formatHeaderDate(today)}</p>
        <h1 className="text-[26px] font-bold">這餐吃什麼？</h1>
      </header>

      <Link
        to="/chef/start"
        className="mx-5 mt-5 flex h-[88px] items-center gap-3.5 rounded-[20px] bg-accent px-[22px] text-text active:brightness-95"
      >
        <Bell aria-hidden="true" size={32} strokeWidth={1.8} />
        <span className="flex flex-col gap-0.5">
          <span className="text-[22px] font-bold">請家人點餐</span>
          {ready && (
            <span className="text-[13px]">
              {active.length === 0
                ? '還沒有食譜，先去新增'
                : `現在可做 ${makeable} 道菜・會通知 ${overview.dinerCount} 位家人`}
            </span>
          )}
        </span>
      </Link>

      {!overview.isPending && !overview.isError && <OpenOrderSummary overview={overview} />}
      <FeedbackHomeLink />
      <ExpiringSection today={today} />
    </>
  )
}
