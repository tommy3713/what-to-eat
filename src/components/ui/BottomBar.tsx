import type { ReactNode } from 'react'

/** 固定在畫面底部的主按鈕區（沒有分頁列的子頁面使用） */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 flex flex-col gap-2 border-t border-border bg-bg px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3">
      {children}
    </div>
  )
}
