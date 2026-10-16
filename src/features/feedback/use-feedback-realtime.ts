import { useRealtimeRefresh } from '../realtime/use-realtime-refresh'
import { FEEDBACK_KEY } from './use-feedback'

const TABLES = ['feedbacks', 'ratings'] as const

/** 回饋與評分的即時更新（廚師端看到新回饋不用重新整理） */
export function useFeedbackRealtime(): boolean {
  return useRealtimeRefresh(TABLES, FEEDBACK_KEY)
}
