import clsx from 'clsx'
import type { ReactNode } from 'react'

type Tone = 'warn' | 'danger' | 'ok' | 'neutral' | 'surface'

type Props = {
  title: ReactNode
  children?: ReactNode
  tone?: Tone
  className?: string
}

const TONE_CLASS: Record<Tone, { box: string; title: string; body: string }> = {
  warn: { box: 'bg-warn-soft', title: 'text-warn-ink', body: 'text-warn-ink' },
  danger: { box: 'bg-danger-soft', title: 'text-danger-ink', body: 'text-danger-ink' },
  ok: { box: 'bg-ok-soft', title: 'text-ok-ink', body: 'text-ok-ink' },
  neutral: { box: 'bg-border', title: 'text-text', body: 'text-muted' },
  surface: { box: 'border border-border bg-surface', title: 'text-text', body: 'text-muted' },
}

/** 提示框：標題＋說明 */
export function Notice({ title, children, tone = 'neutral', className }: Props) {
  const t = TONE_CLASS[tone]
  return (
    <div role="note" className={clsx('flex flex-col gap-1 rounded-[14px] px-4 py-3.5', t.box, className)}>
      <span className={clsx('text-sm font-bold', t.title)}>{title}</span>
      {children && <span className={clsx('text-[13px] leading-relaxed', t.body)}>{children}</span>}
    </div>
  )
}
