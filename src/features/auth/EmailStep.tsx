import { Soup } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { IconBadge } from '../../components/ui/IconBadge'
import { authErrorMessage, useSendOtp } from './use-auth-actions'

type Props = { onSent: (email: string) => void }

export function EmailStep({ onSent }: Props) {
  const [email, setEmail] = useState('')
  const sendOtp = useSendOtp()

  const normalized = email.trim().toLowerCase()
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    sendOtp.mutate(normalized, { onSuccess: () => onSent(normalized) })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <div className="mt-24 flex flex-col gap-2.5">
        <IconBadge>
          <Soup size={30} strokeWidth={1.8} />
        </IconBadge>
        <h1 className="mt-3.5 text-[28px] font-bold">登入</h1>
        <p className="text-[15px] leading-relaxed text-muted">輸入你的 email，我們會寄 6 位數驗證碼給你。</p>
      </div>

      <label className="mt-8 flex flex-col gap-2">
        <span className="text-sm font-bold">Email</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-14 rounded-xl border-[1.5px] border-border bg-surface px-4 text-[17px] outline-none focus:border-primary"
        />
      </label>

      {sendOtp.isError && (
        <p role="alert" className="mt-3 text-sm text-danger-ink">
          {authErrorMessage(sendOtp.error)}
        </p>
      )}

      <Button type="submit" size="lg" radius={14} className="mt-6" disabled={!valid} loading={sendOtp.isPending}>
        {sendOtp.isPending ? '寄送中…' : '寄驗證碼'}
      </Button>
    </form>
  )
}
