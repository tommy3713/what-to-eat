/** 唯讀的編號步驟清單；沒有步驟時顯示 emptyText */
export function StepsList({ steps, emptyText }: { steps: readonly string[]; emptyText: string }) {
  if (steps.length === 0) {
    return (
      <p className="mx-5 mt-2 rounded-2xl border border-border bg-surface px-4 py-3.5 text-sm text-muted">{emptyText}</p>
    )
  }
  return (
    <ol className="mx-5 mt-2 flex flex-col rounded-2xl border border-border bg-surface px-4 py-1">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-2.5 border-divider py-2.5 [&:not(:first-child)]:border-t">
          <span
            aria-hidden="true"
            className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-white"
          >
            {i + 1}
          </span>
          <span className="whitespace-pre-line text-[15px] leading-relaxed">
            <span className="sr-only">第 {i + 1} 步：</span>
            {step}
          </span>
        </li>
      ))}
    </ol>
  )
}
