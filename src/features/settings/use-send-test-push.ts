import { useMutation } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

export type PushResult = { sent: number; failed: number }

function isPushResult(value: unknown): value is PushResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'sent' in value &&
    typeof value.sent === 'number' &&
    'failed' in value &&
    typeof value.failed === 'number'
  )
}

/** 呼叫 Edge Function send-test-push；不指定 user_id 即送給所有用餐者 */
export function useSendTestPush() {
  return useMutation({
    mutationFn: async (userId?: string): Promise<PushResult> => {
      const { data, error } = await supabase.functions.invoke<unknown>('send-test-push', {
        body: userId ? { user_id: userId } : {},
      })
      if (error) throw error
      if (!isPushResult(data)) throw new Error('send-test-push 回傳格式不正確')
      return data
    },
  })
}
