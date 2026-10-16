import { APP_TIME_ZONE } from '../../lib/constants'
import { formatMoment } from '../../lib/date'
import { formatScore } from '../../lib/rating'

type Props = {
  content: string
  who: string
  /** 該人對這道菜的分數；undefined＝不顯示分數欄（例：食譜頁橫幅） */
  score?: number | null
  createdAt: string
  today: string
}

/** 一則回饋：內容＋「老婆・★ 4.0・今天 19:20」 */
export function FeedbackEntry({ content, who, score, createdAt, today }: Props) {
  const parts = [who]
  if (score !== undefined) parts.push(score === null ? '未評分' : `★ ${formatScore(score)}`)
  parts.push(formatMoment(createdAt, today, APP_TIME_ZONE))
  return (
    <div className="flex flex-col gap-1 border-l-[3px] border-accent pl-3">
      <span className="whitespace-pre-line text-[15px] leading-normal">{content}</span>
      <span className="text-xs text-muted">{parts.join('・')}</span>
    </div>
  )
}
