import { Check } from 'lucide-react'
import { IconBadge } from '../../components/ui/IconBadge'

/** /order（M0 暫時版：只確認通知已開啟；點餐在 M3 完成） */
export function OrderPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center px-6 pb-safe-bottom pt-safe-top text-center">
      <div className="mt-[110px] flex flex-col items-center gap-3.5">
        <IconBadge size="lg">
          <Check size={52} strokeWidth={1.7} />
        </IconBadge>
        <h1 className="mt-3.5 text-[28px] font-bold">都設定好了</h1>
        <p className="text-base leading-relaxed text-muted">
          廚師開始點餐時，你會收到通知。
          <br />
          現在可以關掉 App 了。
        </p>
      </div>
    </main>
  )
}
