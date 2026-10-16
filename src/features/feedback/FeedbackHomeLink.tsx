import { Link } from 'react-router'
import { useAllFeedbacks } from './use-feedback'
import { useFeedbackRealtime } from './use-feedback-realtime'

/** 首頁「N 則用餐回饋待處理」入口；沒有未處理的就不顯示（SPEC §5.11） */
export function FeedbackHomeLink() {
  useFeedbackRealtime()
  const feedbacks = useAllFeedbacks()
  const open = (feedbacks.data ?? []).filter((f) => f.status === 'open').length
  if (open === 0) return null

  return (
    <Link
      to="/chef/feedback"
      className="mx-5 mt-4 flex items-center gap-3 rounded-2xl border border-accent bg-warn-soft px-4 py-3.5 active:brightness-95"
    >
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-bold">{open} 則用餐回饋待處理</span>
        <span className="text-[13px] text-muted">可以回去調整食譜</span>
      </span>
      <span className="text-sm font-bold">查看 →</span>
    </Link>
  )
}
