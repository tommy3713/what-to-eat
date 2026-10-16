import { MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { IconBadge } from '../../components/ui/IconBadge'
import { Notice } from '../../components/ui/Notice'
import { OTP_LENGTH, OTP_RESEND_SECONDS } from '../../lib/constants'
import { OtpInput } from './OtpInput'
import { authErrorMessage, useSendOtp, useVerifyOtp } from './use-auth-actions'

type Props = {
  email: string
  sentAt: number
  onResent: () => void
  onChangeEmail: () => void
}

function secondsLeftSince(sentAt: number): number {
  return Math.max(0, OTP_RESEND_SECONDS - Math.floor((Date.now() - sentAt) / 1000))
}

function useSecondsLeft(sentAt: number): number {
  const [left, setLeft] = useState(() => secondsLeftSince(sentAt))

  useEffect(() => {
    const tick = () => setLeft(secondsLeftSince(sentAt))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [sentAt])

  return left
}

export function OtpStep({ email, sentAt, onResent, onChangeEmail }: Props) {
  const [code, setCode] = useState('')
  const verify = useVerifyOtp()
  const resend = useSendOtp()
  const secondsLeft = useSecondsLeft(sentAt)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (code.length !== OTP_LENGTH) return
    // 成功後 AuthProvider 會收到新的 session，路由自動導向
    verify.mutate({ email, token: code })
  }

  function handleResend() {
    verify.reset()
    setCode('')
    resend.mutate(email, { onSuccess: onResent })
  }

  const error = verify.error ?? resend.error

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <div className="mt-24 flex flex-col gap-2.5">
        <IconBadge>
          <MailCheck size={30} strokeWidth={1.8} />
        </IconBadge>
        <h1 className="mt-3.5 text-[28px] font-bold">輸入驗證碼</h1>
        <p className="break-all text-[15px] leading-relaxed text-muted">
          驗證碼已寄到 {email}，請在這個畫面輸入 6 位數字。
        </p>
      </div>

      <OtpInput value={code} onChange={setCode} disabled={verify.isPending} />

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-ink">
          {authErrorMessage(error)}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        radius={14}
        className="mt-6"
        disabled={code.length !== OTP_LENGTH}
        loading={verify.isPending}
      >
        {verify.isPending ? '登入中…' : '登入'}
      </Button>

      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={onChangeEmail} className="min-h-[44px] text-sm text-muted underline">
          換一個 email
        </button>
        {secondsLeft > 0 ? (
          <span className="text-sm text-muted">{secondsLeft} 秒後可重新寄送</span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resend.isPending}
            className="min-h-[44px] text-sm font-bold text-primary disabled:opacity-50"
          >
            {resend.isPending ? '寄送中…' : '重新寄送'}
          </button>
        )}
      </div>

      <Notice tone="warn" title="只輸入數字，不要點信裡的連結" className="mt-auto">
        從信件點連結會開在 Safari，主畫面上的 App 不會登入。
      </Notice>
    </form>
  )
}
