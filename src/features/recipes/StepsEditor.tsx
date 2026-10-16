import { Plus, X } from 'lucide-react'

type Props = {
  steps: string[]
  onChange: (steps: string[]) => void
  /** 每一步的稱呼，用在讀屏標籤與新增按鈕，例如「備料」「步驟」 */
  noun: string
}

/** 備料／做法：一步一格，可新增、刪除（拖曳排序不在 MVP） */
export function StepsEditor({ steps, onChange, noun }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {steps.map((step, index) => (
        <div
          // 步驟沒有穩定 id；只在尾端新增，刪除時整列重新渲染即可
          key={index}
          className="flex items-start gap-2.5 rounded-[14px] border border-border bg-surface py-2.5 pl-3 pr-1.5"
        >
          <span className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-bold text-white">
            {index + 1}
          </span>
          <textarea
            aria-label={`${noun} ${index + 1}`}
            value={step}
            rows={2}
            onChange={(e) => onChange(steps.map((s, i) => (i === index ? e.target.value : s)))}
            className="min-w-0 flex-1 resize-none bg-transparent py-0.5 text-base leading-normal outline-none [field-sizing:content]"
          />
          <button
            type="button"
            aria-label={`刪除${noun} ${index + 1}`}
            onClick={() => onChange(steps.filter((_, i) => i !== index))}
            className="flex h-11 w-9 shrink-0 items-center justify-center text-muted"
          >
            <X aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...steps, ''])}
        className="flex h-12 items-center justify-center gap-1 rounded-[14px] border-[1.5px] border-dashed border-muted text-sm font-bold"
      >
        <Plus aria-hidden="true" size={16} strokeWidth={2} />
        新增{noun}
      </button>
    </div>
  )
}
