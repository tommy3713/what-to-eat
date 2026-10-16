import { useToday } from '../inventory/use-today'
import { useProfiles } from '../orders/use-orders'
import { FeedbackEntry } from './FeedbackEntry'
import { RatingText } from './RatingText'
import { useAllFeedbacks, useMarkFeedbackDone, useRecipeRatings } from './use-feedback'
import { useFeedbackRealtime } from './use-feedback-realtime'

/** 食譜編輯頁頂端：平均評分（常駐）＋未處理回饋橫幅（SPEC §5.11、§5.12） */
export function RecipeFeedbackBanner({ recipeId }: { recipeId: string }) {
  useFeedbackRealtime()
  const today = useToday()
  const ratings = useRecipeRatings([recipeId])
  const feedbacks = useAllFeedbacks()
  const profiles = useProfiles()
  const markDone = useMarkFeedbackDone()

  const open = (feedbacks.data ?? []).filter((f) => f.recipe_id === recipeId && f.status === 'open')

  return (
    <>
      <p className="mx-5 mt-1.5 text-sm text-muted">
        平均評分 {ratings.isPending ? '…' : <RatingText summary={ratings.data?.get(recipeId)} />}
      </p>
      {open.length > 0 && (
        <section className="mx-5 mt-2 flex flex-col gap-2.5 rounded-2xl border border-accent bg-warn-soft px-4 py-3.5">
          <h2 className="text-sm font-bold">這道菜有 {open.length} 則用餐回饋</h2>
          {open.map((f) => (
            <FeedbackEntry
              key={f.id}
              content={f.content}
              who={profiles.data?.names.get(f.diner_id) ?? '家人'}
              createdAt={f.created_at}
              today={today}
            />
          ))}
          {markDone.isError && (
            <p role="alert" className="text-[13px] text-danger-ink">
              標記失敗，請再試一次。
            </p>
          )}
          <button
            type="button"
            disabled={markDone.isPending}
            onClick={() => markDone.mutate(open.map((f) => f.id))}
            className="flex min-h-11 items-center justify-center rounded-xl border-[1.5px] border-primary bg-surface text-[13px] font-bold disabled:opacity-50"
          >
            {markDone.isPending ? '標記中…' : '改好了，標為已處理'}
          </button>
        </section>
      )}
    </>
  )
}
