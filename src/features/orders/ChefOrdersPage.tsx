import clsx from 'clsx'
import { useLocation, useSearchParams } from 'react-router'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { Notice } from '../../components/ui/Notice'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { OrdersTab } from './OrdersTab'
import { ShoppingTab } from './ShoppingTab'
import { useOrderOverview } from './use-order-overview'
import { useOrderRealtime } from './use-order-realtime'

type Tab = 'orders' | 'shopping'

function notifiedCount(state: unknown): number | null {
  if (typeof state !== 'object' || state === null || !('notified' in state)) return null
  return typeof state.notified === 'number' ? state.notified : null
}

/** /chef/orders：訂單與待買兩個分頁，Realtime 即時更新 */
export function ChefOrdersPage() {
  const overview = useOrderOverview()
  const connected = useOrderRealtime()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'shopping' ? 'shopping' : 'orders'
  const notified = notifiedCount(location.state)
  const closed = Boolean(overview.session?.closed_at)

  return (
    <div>
      <header className="flex items-baseline justify-between px-5 pt-7">
        <h1 className="text-[26px] font-bold">訂單</h1>
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          <span
            aria-hidden="true"
            className={clsx('h-2 w-2 rounded-full', connected || closed ? 'bg-ok' : 'bg-border')}
          />
          {closed ? '已結束點餐' : connected ? '即時更新中' : '連線中…'}
        </span>
      </header>

      <div className="mx-5 mt-3.5">
        <SegmentedControl
          label="訂單分頁"
          value={tab}
          onChange={(next) => setParams(next === 'shopping' ? { tab: 'shopping' } : {}, { replace: true })}
          options={[
            { value: 'orders', label: '訂單' },
            { value: 'shopping', label: '待買', badge: overview.shopping.length },
          ]}
        />
      </div>

      {notified !== null && tab === 'orders' && (
        <Notice tone={notified > 0 ? 'ok' : 'warn'} className="mx-5 mt-3" title={notified > 0 ? '已通知家人' : '單開好了，但沒有送出通知'}>
          {notified > 0 ? `送到 ${notified} 支裝置。` : '家人可能還沒開啟通知，請家人直接打開 App 看菜單。'}
        </Notice>
      )}

      {overview.isError ? (
        <InlineStatus kind="error" message="讀取訂單失敗。" onRetry={overview.refetch} />
      ) : overview.isPending ? (
        <InlineStatus kind="loading" />
      ) : tab === 'orders' ? (
        <OrdersTab overview={overview} />
      ) : (
        <ShoppingTab items={overview.shopping} />
      )}
    </div>
  )
}
