import { Link } from 'react-router'
import { formatShortDate } from '../../lib/date'
import { formatQuantity } from '../../lib/quantity'
import { ExpiryBadge, ExpiryDot } from './ExpiryBadge'
import type { InventoryItem } from './use-inventory'

type Props = { items: InventoryItem[]; today: string }

/** 冰箱列表：每列一個批次，點進去可編輯 */
export function InventoryList({ items, today }: Props) {
  return (
    <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
      {items.map((item) => (
        <li key={item.id} className="border-t border-divider first:border-t-0">
          <Link
            to={`/chef/inventory/${item.id}`}
            className="flex min-h-[44px] items-center gap-3 px-4 py-3 active:bg-bg"
          >
            <ExpiryDot expiresOn={item.expires_on} today={today} />
            <span className="flex min-w-0 flex-1 flex-col gap-px">
              <span className="flex items-center gap-1.5 text-[15px] font-medium">
                <span className="truncate">{item.ingredient.name}</span>
                {item.ingredient.is_seasoning && (
                  <span className="shrink-0 rounded-md bg-chip px-1.5 py-px text-[11px] font-medium text-muted">
                    調味料
                  </span>
                )}
              </span>
              <span className="text-xs text-muted">
                {formatQuantity(item.quantity)} {item.ingredient.unit}・到期 {formatShortDate(item.expires_on, today)}
              </span>
            </span>
            <ExpiryBadge expiresOn={item.expires_on} today={today} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
