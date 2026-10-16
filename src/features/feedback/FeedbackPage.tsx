import { Link } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { eatenRecipeIds } from '../../lib/order-session'
import { useCurrentProfile } from '../auth/RequireRole'
import { useOrderRealtime } from '../orders/use-order-realtime'
import { useLatestSession, useSessionItems } from '../orders/use-orders'
import { ReviewForm } from './ReviewForm'
import { useMyReview } from './use-feedback'
import { useFeedbackRealtime } from './use-feedback-realtime'

/** /feedback：最近一張已結束的單，她吃過的每道菜的評分與文字回饋（SPEC §5.11） */
export function FeedbackPage() {
  const profile = useCurrentProfile()
  useOrderRealtime()
  // 廚師標為已處理時，文字框即時鎖定
  useFeedbackRealtime()
  const latest = useLatestSession()
  const session = latest.data?.closed_at ? latest.data : null
  const items = useSessionItems(session?.id)
  const review = useMyReview(session?.id, profile.id)

  if (latest.isError || items.isError || review.isError) {
    return (
      <FullScreenStatus
        kind="error"
        message="讀取失敗，請檢查網路。"
        onRetry={() => {
          void latest.refetch()
          void items.refetch()
          void review.refetch()
        }}
      />
    )
  }
  if (latest.isPending || (session && (items.isPending || review.isPending))) return <FullScreenStatus kind="loading" />

  const mine = new Set((items.data ?? []).filter((i) => i.diner_id === profile.id).map((i) => i.recipe_id))
  const eaten = session ? eatenRecipeIds(session.final_menu, session.menu, mine) : []
  const dishes = session ? session.menu.filter((m) => eaten.includes(m.recipe_id)) : []

  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader title="" to="/order" backLabel="返回菜單" />
      <header className="flex flex-col gap-1.5 px-5">
        <h1 className="text-[28px] font-bold">吃得怎麼樣？</h1>
        <p className="text-[15px] leading-relaxed text-muted">幫每道菜打個分數，有想調整的地方也可以寫下來。都是選填。</p>
      </header>

      {!session || dishes.length === 0 || !review.data ? (
        <div className="mx-5 mt-10 flex flex-col items-center gap-3 text-center">
          <p className="text-[17px] font-bold">現在沒有可以回饋的菜</p>
          <p className="text-sm text-muted">廚師確認今日菜單後，才能對吃過的菜留下回饋；開了新的點餐單後，上一餐就不能再改。</p>
          <Link to="/order" className="flex min-h-[44px] items-center text-[15px] font-bold underline">
            回到菜單
          </Link>
        </div>
      ) : (
        <ReviewForm
          key={session.id}
          sessionId={session.id}
          dinerId={profile.id}
          dishes={dishes}
          feedbacks={review.data.feedbacks}
          ratings={review.data.ratings}
        />
      )}
    </div>
  )
}
