import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../types/database'

export type Feedback = Tables<'feedbacks'>
export type Rating = Tables<'ratings'>
export type RatingSummary = { avg: number; count: number }

/** 回饋與評分相關查詢的前綴；Realtime 收到變動時整組重新讀取 */
export const FEEDBACK_KEY = ['feedback'] as const

/** 各食譜的平均分數與人數（get_recipe_ratings，只回傳彙總） */
export function useRecipeRatings(recipeIds: readonly string[]) {
  const ids = [...new Set(recipeIds)].sort()
  return useQuery({
    queryKey: [...FEEDBACK_KEY, 'averages', ids],
    enabled: ids.length > 0,
    queryFn: async (): Promise<Map<string, RatingSummary>> => {
      const { data, error } = await supabase.rpc('get_recipe_ratings', { p_recipe_ids: ids })
      if (error) throw error
      return new Map(data.map((r) => [r.recipe_id, { avg: Number(r.avg_score), count: r.rating_count }]))
    },
  })
}

/** 用餐者自己在這張單的回饋與評分 */
export function useMyReview(sessionId: string | undefined, dinerId: string) {
  return useQuery({
    queryKey: [...FEEDBACK_KEY, 'mine', sessionId, dinerId],
    enabled: Boolean(sessionId),
    queryFn: async () => {
      const [feedbacks, ratings] = await Promise.all([
        supabase.from('feedbacks').select('*').eq('session_id', sessionId ?? '').eq('diner_id', dinerId),
        supabase.from('ratings').select('*').eq('session_id', sessionId ?? '').eq('diner_id', dinerId),
      ])
      if (feedbacks.error) throw feedbacks.error
      if (ratings.error) throw ratings.error
      return {
        feedbacks: new Map(feedbacks.data.map((f) => [f.recipe_id, f])),
        ratings: new Map(ratings.data.map((r) => [r.recipe_id, Number(r.score)])),
      }
    },
  })
}

export type ReviewEntry = {
  recipeId: string
  recipeName: string
  /** 已去頭尾空白；空字串＝不留文字 */
  content: string
  score: number | null
  /** 原本是否已有文字回饋／評分；文字已被廚師處理（鎖定）時不送 */
  hadFeedback: boolean
  feedbackLocked: boolean
  hadRating: boolean
}

/**
 * 送出回饋與評分（SPEC §5.11）：有填的建立或更新，清空的刪除，都沒填的菜不建立紀錄。
 * 已被廚師標為已處理的文字回饋不動。
 */
export function useSubmitReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ sessionId, dinerId, entries }: { sessionId: string; dinerId: string; entries: ReviewEntry[] }) => {
      const key = { session_id: sessionId, diner_id: dinerId }
      const editable = entries.filter((e) => !e.feedbackLocked)
      const feedbackUpserts = editable
        .filter((e) => e.content !== '')
        .map((e) => ({ ...key, recipe_id: e.recipeId, recipe_name: e.recipeName, content: e.content }))
      const feedbackDeletes = editable.filter((e) => e.content === '' && e.hadFeedback).map((e) => e.recipeId)
      const ratingUpserts = entries
        .filter((e): e is ReviewEntry & { score: number } => e.score !== null)
        .map((e) => ({ ...key, recipe_id: e.recipeId, score: e.score }))
      const ratingDeletes = entries.filter((e) => e.score === null && e.hadRating).map((e) => e.recipeId)

      const conflict = { onConflict: 'session_id,recipe_id,diner_id' }
      const results = await Promise.all([
        feedbackUpserts.length > 0 ? supabase.from('feedbacks').upsert(feedbackUpserts, conflict) : null,
        feedbackDeletes.length > 0
          ? supabase.from('feedbacks').delete().match(key).in('recipe_id', feedbackDeletes)
          : null,
        ratingUpserts.length > 0 ? supabase.from('ratings').upsert(ratingUpserts, conflict) : null,
        ratingDeletes.length > 0 ? supabase.from('ratings').delete().match(key).in('recipe_id', ratingDeletes) : null,
      ])
      const failed = results.find((r) => r?.error)
      if (failed?.error) throw failed.error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: FEEDBACK_KEY }),
  })
}

export type FeedbackWithRating = Feedback & { score: number | null }

/** 廚師端：全部回饋（新的在前），附上同一人對同一道菜在同一張單的分數 */
export function useAllFeedbacks() {
  return useQuery({
    queryKey: [...FEEDBACK_KEY, 'all'],
    queryFn: async (): Promise<FeedbackWithRating[]> => {
      const { data, error } = await supabase.from('feedbacks').select('*').order('created_at', { ascending: false })
      if (error) throw error
      const sessionIds = [...new Set(data.map((f) => f.session_id))]
      const ratings =
        sessionIds.length > 0
          ? await supabase.from('ratings').select('session_id, recipe_id, diner_id, score').in('session_id', sessionIds)
          : { data: [], error: null }
      if (ratings.error) throw ratings.error
      const scoreOf = new Map(
        ratings.data.map((r) => [`${r.session_id}/${r.recipe_id}/${r.diner_id}`, Number(r.score)]),
      )
      return data.map((f) => ({ ...f, score: scoreOf.get(`${f.session_id}/${f.recipe_id}/${f.diner_id}`) ?? null }))
    },
  })
}

/** 標為已處理 */
export function useMarkFeedbackDone() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('feedbacks').update({ status: 'done' }).in('id', ids)
      if (error) throw error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: FEEDBACK_KEY }),
  })
}
