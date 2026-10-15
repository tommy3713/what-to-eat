import clsx from 'clsx'
import type { ExpiryStatus } from '../../lib/expiry'
import { expiryLabel, expiryStatus } from '../../lib/expiry'

const BADGE_CLASS: Record<ExpiryStatus, string> = {
  expired: 'bg-danger-soft text-danger-ink',
  soon: 'bg-warn-soft text-warn-ink',
  ok: 'bg-ok-soft text-ok-ink',
}

const DOT_CLASS: Record<ExpiryStatus, string> = {
  expired: 'bg-danger',
  soon: 'bg-warn',
  ok: 'bg-ok',
}

type Props = { expiresOn: string; today: string }

/** 到期狀態標籤：顏色＋文字（「剩 2 天」），不單靠顏色 */
export function ExpiryBadge({ expiresOn, today }: Props) {
  return (
    <span
      className={clsx(
        'shrink-0 whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-bold',
        BADGE_CLASS[expiryStatus(expiresOn, today)],
      )}
    >
      {expiryLabel(expiresOn, today)}
    </span>
  )
}

/** 清單列左側的狀態圓點（輔助，旁邊一定有 ExpiryBadge 文字） */
export function ExpiryDot({ expiresOn, today }: Props) {
  return (
    <span
      aria-hidden="true"
      className={clsx('h-2.5 w-2.5 shrink-0 rounded-full', DOT_CLASS[expiryStatus(expiresOn, today)])}
    />
  )
}
