import { Loader2 } from 'lucide-react'
import { Button } from './Button'

type Props =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; onRetry?: () => void }

/** 整頁的載入中／錯誤狀態 */
export function FullScreenStatus(props: Props) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 pb-safe-bottom pt-safe-top text-center">
      {props.kind === 'loading' ? (
        <>
          <Loader2 aria-hidden="true" className="h-8 w-8 animate-spin text-primary" />
          <p className="text-[15px] text-muted">載入中…</p>
        </>
      ) : (
        <>
          <p className="text-[15px] leading-relaxed text-text">{props.message}</p>
          {props.onRetry && (
            <Button variant="outline" className="max-w-[240px]" onClick={props.onRetry}>
              再試一次
            </Button>
          )}
        </>
      )}
    </main>
  )
}
