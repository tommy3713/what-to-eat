import clsx from 'clsx'
import type { OrderMode } from '../../lib/order-session'
import type { DinerReply } from '../../lib/replies'
import { repliedCount, replyLabel } from '../../lib/replies'

type Props = {
  replies: readonly DinerReply[]
  mode: OrderMode
  nameOf: (dinerId: string) => string
}

const CHIP = 'shrink-0 rounded-full px-2.5 py-[3px] text-xs font-bold'

/** 確認前的「家人回覆」卡片（SPEC D20、§5.8）：每人一行，狀態用文字表示，不單靠顏色 */
export function RepliesCard({ replies, mode, nameOf }: Props) {
  if (replies.length === 0) return null

  return (
    <section aria-label="家人回覆" className="mx-5 mt-3 flex flex-col rounded-2xl border border-border bg-surface px-4 py-2.5">
      <div className="flex items-baseline justify-between pb-1">
        <h2 className="text-sm font-bold">家人回覆</h2>
        <span className="text-[13px] text-muted">
          {repliedCount(replies)}／{replies.length} 人
        </span>
      </div>
      <ul>
        {replies.map((reply) => (
          <li
            key={reply.dinerId}
            className="flex min-h-9 items-center justify-between border-t border-divider first:border-t-0"
          >
            <span className="text-[15px] font-medium">{nameOf(reply.dinerId)}</span>
            <span
              className={clsx(
                reply.kind === 'ordered' && [CHIP, 'bg-primary-tint text-primary'],
                reply.kind === 'skipped' && [CHIP, 'bg-soft text-text'],
                reply.kind === 'none' && 'text-[13px] text-muted',
              )}
            >
              {replyLabel(reply, mode)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
