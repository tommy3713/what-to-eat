import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'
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

/** 依失敗原因給出可行動的訊息，不要一律說「檢查網路」 */
export function testPushErrorMessage(error: unknown): { title: string; detail?: string } {
  if (error instanceof FunctionsFetchError) {
    return { title: '連不上伺服器', detail: '請檢查網路後再試一次。' }
  }
  if (error instanceof FunctionsRelayError) {
    return { title: '伺服器暫時沒有回應', detail: '請稍等一下再試。' }
  }
  if (error instanceof FunctionsHttpError) {
    const context: unknown = error.context
    const status = context instanceof Response ? context.status : 0
    switch (status) {
      case 401:
        return { title: '登入已過期', detail: '請登出後重新登入，再試一次。' }
      case 403:
        return { title: '沒有權限', detail: '只有廚師可以發送測試推播。' }
      case 404:
        return {
          title: '推播功能還沒部署',
          detail: '請執行 supabase functions deploy send-test-push。',
        }
      default:
        return {
          title: `伺服器發生錯誤（${status || '未知'}）`,
          detail: '可能是 VAPID 金鑰設定有誤。請到 Supabase → Edge Functions → send-test-push → Logs 查看。',
        }
    }
  }
  return { title: '發送失敗', detail: '伺服器回傳的資料不正確，請稍後再試。' }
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
