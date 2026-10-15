import { Loader2 } from 'lucide-react'
import { Button } from './Button'

type Props =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; onRetry?: () => void }
  | { kind: 'empty'; title: string; detail?: string }

/** 頁面內區塊的載入中／錯誤／空狀態 */
export function InlineStatus(props: Props) {
  if (props.kind === 'loading') {
    return (
      <div className="flex justify-center py-12" role="status">
        <Loader2 aria-hidden="true" className="h-7 w-7 animate-spin text-primary" />
        <span className="sr-only">載入中…</span>
      </div>
    )
  }
  if (props.kind === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <p role="alert" className="text-[15px] text-text">
          {props.message}
        </p>
        {props.onRetry && (
          <Button variant="outline" className="max-w-[200px]" onClick={props.onRetry}>
            再試一次
          </Button>
        )}
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-10 text-center">
      <p className="text-[15px] font-bold">{props.title}</p>
      {props.detail && <p className="text-sm text-muted">{props.detail}</p>}
    </div>
  )
}
