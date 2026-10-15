import { Check, Share, SquarePlus, Smartphone } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { IconBadge } from '../../components/ui/IconBadge'
import { Notice } from '../../components/ui/Notice'
import { isStandalone } from '../../lib/standalone'

const STEPS: { content: ReactNode; icon: ReactNode }[] = [
  { content: <>點 Safari 下方的<b>分享</b>按鈕</>, icon: <Share size={28} strokeWidth={1.8} /> },
  { content: <>往下滑，選<b>加入主畫面</b></>, icon: <SquarePlus size={28} strokeWidth={1.8} /> },
  { content: <>按右上角<b>新增</b>，然後從主畫面的圖示開啟</>, icon: <Check size={28} strokeWidth={1.8} /> },
]

/** /install：非主畫面 App 的用餐者看到的引導 */
export function InstallPage() {
  if (isStandalone()) return <Navigate to="/" replace />

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),40px)] pt-safe-top">
      <div className="mt-[88px] flex flex-col gap-2.5">
        <IconBadge>
          <Smartphone size={30} strokeWidth={1.8} />
        </IconBadge>
        <h1 className="mt-3.5 text-[28px] font-bold">先把 App 放到主畫面</h1>
        <p className="text-[15px] leading-relaxed text-muted">
          加入主畫面後，才收得到「這餐想吃什麼？」的通知。只要做一次。
        </p>
      </div>

      <ol className="mt-7 flex flex-col gap-3">
        {STEPS.map((step, i) => (
          <li key={i} className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-white">
              {i + 1}
            </span>
            <span className="flex-1 text-[15px] leading-normal">{step.content}</span>
            <span aria-hidden="true">{step.icon}</span>
          </li>
        ))}
      </ol>

      <Notice tone="neutral" title="看不到「加入主畫面」？" className="mt-auto">
        請確認是用 Safari 開啟這個網頁，並且 iPhone 是 iOS 16.4 以上。
      </Notice>
    </main>
  )
}
