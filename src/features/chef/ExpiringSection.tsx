import { Link } from 'react-router'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { HOME_EXPIRING_LIMIT } from '../../lib/constants'
import { expiringSoon } from '../../lib/expiry'
import { formatQuantity } from '../../lib/quantity'
import { ExpiryBadge, ExpiryDot } from '../inventory/ExpiryBadge'
import { useInventory } from '../inventory/use-inventory'

/** 首頁「快過期，優先吃掉」：已過期與 3 天內到期的前 5 項 */
export function ExpiringSection({ today }: { today: string }) {
  const inventory = useInventory()

  const items = expiringSoon(
    (inventory.data ?? []).map((item) => ({ ...item, name: item.ingredient.name, expiresOn: item.expires_on })),
    today,
    HOME_EXPIRING_LIMIT,
  )

  return (
    <section className="mx-5 mt-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-bold">快過期，優先吃掉</h2>
        <Link to="/chef/inventory" className="-my-3 flex min-h-[44px] items-center text-[13px] text-muted">
          全部 →
        </Link>
      </div>

      <div className="mt-2.5">
        {inventory.isPending ? (
          <InlineStatus kind="loading" />
        ) : inventory.isError ? (
          <InlineStatus kind="error" message="讀取冰箱失敗。" onRetry={() => void inventory.refetch()} />
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface px-4 py-5 text-center text-sm text-muted">
            沒有快過期的食材
          </p>
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 border-t border-divider px-4 py-3 first:border-t-0">
                <ExpiryDot expiresOn={item.expires_on} today={today} />
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{item.name}</span>
                <span className="shrink-0 text-[13px] text-muted">
                  {formatQuantity(item.quantity)} {item.ingredient.unit}
                </span>
                <ExpiryBadge expiresOn={item.expires_on} today={today} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
