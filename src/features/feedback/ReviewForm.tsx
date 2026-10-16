import { useState } from 'react'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { MenuEntry } from '../../lib/order-session'
import { RatingInput } from './RatingInput'
import type { Feedback, ReviewEntry } from './use-feedback'
import { useSubmitReview } from './use-feedback'

type Draft = { score: number | null; content: string }

type Props = {
  sessionId: string
  dinerId: string
  dishes: MenuEntry[]
  feedbacks: ReadonlyMap<string, Feedback>
  ratings: ReadonlyMap<string, number>
}

const CONTENT_MAX = 500

function initialDrafts(dishes: MenuEntry[], feedbacks: Props['feedbacks'], ratings: Props['ratings']) {
  return new Map<string, Draft>(
    dishes.map((d) => [d.recipe_id, { score: ratings.get(d.recipe_id) ?? null, content: feedbacks.get(d.recipe_id)?.content ?? '' }]),
  )
}

/** 每道菜：星星評分＋文字回饋，都是選填，一次送出（SPEC §5.11） */
export function ReviewForm({ sessionId, dinerId, dishes, feedbacks, ratings }: Props) {
  const submit = useSubmitReview()
  const [baseline, setBaseline] = useState(() => initialDrafts(dishes, feedbacks, ratings))
  const [drafts, setDrafts] = useState(baseline)
  const [sent, setSent] = useState(false)

  const changed = dishes.some((d) => {
    const a = drafts.get(d.recipe_id)
    const b = baseline.get(d.recipe_id)
    return a?.score !== b?.score || a?.content.trim() !== b?.content.trim()
  })

  function update(recipeId: string, patch: Partial<Draft>) {
    setSent(false)
    setDrafts((prev) => {
      const next = new Map(prev)
      const current = next.get(recipeId) ?? { score: null, content: '' }
      next.set(recipeId, { ...current, ...patch })
      return next
    })
  }

  function send() {
    const entries: ReviewEntry[] = dishes.map((d) => {
      const draft = drafts.get(d.recipe_id) ?? { score: null, content: '' }
      const base = baseline.get(d.recipe_id)
      return {
        recipeId: d.recipe_id,
        recipeName: d.name,
        content: draft.content.trim(),
        score: draft.score,
        hadFeedback: Boolean(base?.content.trim()),
        feedbackLocked: feedbacks.get(d.recipe_id)?.status === 'done',
        hadRating: base?.score !== null && base?.score !== undefined,
      }
    })
    submit.mutate(
      { sessionId, dinerId, entries },
      {
        onSuccess: () => {
          setBaseline(drafts)
          setSent(true)
        },
      },
    )
  }

  return (
    <>
      <div className="mx-5 mt-[18px] flex flex-1 flex-col gap-3 pb-6">
        {dishes.map((dish) => {
          const draft = drafts.get(dish.recipe_id) ?? { score: null, content: '' }
          const locked = feedbacks.get(dish.recipe_id)?.status === 'done'
          const fieldId = `feedback-${dish.recipe_id}`
          return (
            <section key={dish.recipe_id} className="flex flex-col gap-3 rounded-[18px] border border-border bg-surface p-4">
              <h2 className="text-lg font-bold">{dish.name}</h2>
              <RatingInput
                label={`${dish.name}的評分`}
                value={draft.score}
                onChange={(score) => update(dish.recipe_id, { score })}
              />
              {locked ? (
                <div className="flex flex-col gap-1 rounded-xl bg-soft px-3.5 py-2.5">
                  <span className="text-[15px] leading-normal">{draft.content}</span>
                  <span className="text-xs text-muted">廚師已處理，文字不能再改（評分還可以改）</span>
                </div>
              ) : (
                <>
                  <label htmlFor={fieldId} className="text-[13px] text-muted">
                    想調整的地方（選填）
                  </label>
                  <textarea
                    id={fieldId}
                    rows={2}
                    maxLength={CONTENT_MAX}
                    value={draft.content}
                    onChange={(e) => update(dish.recipe_id, { content: e.target.value })}
                    placeholder="例如：可以多加一顆蛋"
                    className="resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[15px] leading-normal outline-none focus:border-primary"
                  />
                </>
              )}
            </section>
          )
        })}
      </div>

      <BottomBar>
        {sent && !changed && (
          <Notice tone="ok" title="送出了，謝謝！">
            廚師處理前都還能回來修改。
          </Notice>
        )}
        {submit.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            送出失敗。如果廚師已經開了新的點餐單，這次的回饋就不能再改了。
          </p>
        )}
        <Button className="min-h-14 rounded-2xl text-[17px]" disabled={!changed} loading={submit.isPending} onClick={send}>
          {submit.isPending ? '送出中…' : '送出'}
        </Button>
        <span className="text-center text-xs leading-normal text-muted">
          評分會算進這道菜的平均分數。文字回饋只有廚師看得到，廚師處理前都能修改。
        </span>
      </BottomBar>
    </>
  )
}
