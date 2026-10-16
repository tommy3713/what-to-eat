import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  title: string
  /** 返回的路徑；傳 onBack 時改用按鈕 */
  to?: string
  onBack?: () => void
  backLabel: string
  right?: ReactNode
}

const BACK_CLASS = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl active:bg-soft'

/** 子頁面頁首：返回＋標題 */
export function BackHeader({ title, to, onBack, backLabel, right }: Props) {
  const icon = <ChevronLeft aria-hidden="true" size={26} strokeWidth={2} />
  return (
    <header className="flex items-center gap-1 px-2 pt-5">
      {onBack ? (
        <button type="button" aria-label={backLabel} className={BACK_CLASS} onClick={onBack}>
          {icon}
        </button>
      ) : (
        <Link to={to ?? '..'} aria-label={backLabel} className={BACK_CLASS}>
          {icon}
        </Link>
      )}
      {/* 沒有標題時（頁面自己有大標題）只留返回鍵 */}
      {title ? <h1 className="flex-1 text-xl font-bold">{title}</h1> : <span className="flex-1" />}
      {right}
    </header>
  )
}
