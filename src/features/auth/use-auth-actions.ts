import { AuthError } from '@supabase/supabase-js'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/** 把 Supabase Auth 的錯誤轉成給使用者看的文字 */
export function authErrorMessage(error: unknown): string {
  if (error instanceof AuthError) {
    // 白名單 trigger 拒絕時，Supabase 回傳「Database error saving new user」
    if (/database error/i.test(error.message)) return '這個 email 不在名單裡，請廚師先把你加進來。'
    if (error.status === 429 || error.code === 'over_email_send_rate_limit') {
      return '寄太多次了，請稍等一下再試。'
    }
    if (error.code === 'otp_expired' || /expired|invalid/i.test(error.message)) {
      return '驗證碼不對或已過期，請再確認一次，或重新寄送。'
    }
  }
  return '出了點問題，請檢查網路後再試一次。'
}

export function useSendOtp() {
  return useMutation({
    mutationFn: async (email: string) => {
      const { error } = await supabase.auth.signInWithOtp({ email })
      if (error) throw error
    },
  })
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: async ({ email, token }: { email: string; token: string }) => {
      const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
      if (error) throw error
    },
  })
}

export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    },
    onSuccess: () => queryClient.clear(),
  })
}
