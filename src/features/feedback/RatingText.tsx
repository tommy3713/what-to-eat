import { formatScore } from '../../lib/rating'
import type { RatingSummary } from './use-feedback'

type Props = {
  summary: RatingSummary | undefined
  /** full：★ 4.5（8 人評分）；compact：★ 4.5 (8)；short：★ 4.5 */
  variant?: 'full' | 'compact' | 'short'
}

/** 平均評分；沒有評分顯示「尚無評分」（SPEC §5.12） */
export function RatingText({ summary, variant = 'full' }: Props) {
  if (!summary || summary.count === 0) return <span className="font-normal text-muted">尚無評分</span>
  const score = `★ ${formatScore(summary.avg)}`
  if (variant === 'short') return <span>{score}</span>
  return (
    <span className="font-bold text-warn-ink">
      {score}
      <span className="font-normal text-muted">
        {variant === 'full' ? `（${summary.count} 人評分）` : ` (${summary.count})`}
      </span>
    </span>
  )
}
