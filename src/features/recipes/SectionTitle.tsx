/** 食譜頁的區段標題：左邊標題、右邊小字說明 */
export function SectionTitle({ title, note }: { title: string; note: string }) {
  return (
    <div className="mx-5 mt-[22px] flex items-baseline justify-between">
      <span className="text-[13px] font-bold text-muted">{title}</span>
      <span className="text-xs text-muted">{note}</span>
    </div>
  )
}
