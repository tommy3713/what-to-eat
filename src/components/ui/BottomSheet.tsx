import type { ReactNode } from 'react'
import { useEffect, useId } from 'react'

type Props = {
  title: string
  subtitle?: ReactNode
  onClose: () => void
  children: ReactNode
}

/** 底部面板：半透明遮罩＋由下往上的白色面板；點遮罩或按 Esc 關閉 */
export function BottomSheet({ title, subtitle, onClose, children }: Props) {
  const titleId = useId()

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button type="button" aria-label="關閉" onClick={onClose} className="absolute inset-0 bg-text/50" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90dvh] flex-col gap-3 overflow-y-auto rounded-t-3xl bg-surface px-5 pb-[max(env(safe-area-inset-bottom),24px)] pt-2.5"
      >
        <span aria-hidden="true" className="h-[5px] w-10 shrink-0 self-center rounded-full bg-border" />
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          {subtitle && <span className="text-[13px] text-muted">{subtitle}</span>}
        </div>
        {children}
      </div>
    </div>
  )
}
