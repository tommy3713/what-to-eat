import clsx from 'clsx'
import { useState } from 'react'
import { OTP_LENGTH } from '../../lib/constants'

type Props = {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

/**
 * 6 格驗證碼。實際只有一個透明的 input 疊在格子上，
 * 讓 iOS 的「從郵件填入驗證碼」與貼上都能一次填滿。
 */
export function OtpInput({ value, onChange, disabled }: Props) {
  const [focused, setFocused] = useState(false)
  const cells = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? '')
  const activeIndex = Math.min(value.length, OTP_LENGTH - 1)

  return (
    <div className="relative mt-8">
      <div aria-hidden="true" className="flex justify-between gap-2">
        {cells.map((digit, i) => (
          <span
            key={i}
            className={clsx(
              'flex h-[60px] w-12 items-center justify-center rounded-xl border-[1.5px] bg-surface text-2xl font-bold',
              digit || (focused && i === activeIndex) ? 'border-primary' : 'border-border',
            )}
          >
            {digit}
          </span>
        ))}
      </div>
      <input
        aria-label={`${OTP_LENGTH} 位數驗證碼`}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={OTP_LENGTH}
        autoFocus
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full bg-transparent text-transparent caret-transparent outline-none"
      />
    </div>
  )
}
