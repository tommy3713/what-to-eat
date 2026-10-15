import { ChevronDown, X } from 'lucide-react'
import { useState } from 'react'

/** 已選標籤預設顯示前幾個，其餘折疊（SPEC §11） */
const VISIBLE_COUNT = 5

export type Tag = { id: string; name: string; detail?: string }

type Props = { tags: Tag[]; onRemove: (id: string) => void; emptyText: string }

export function SelectedTags({ tags, onRemove, emptyText }: Props) {
  const [expanded, setExpanded] = useState(false)
  if (tags.length === 0) return <p className="px-1 text-[13px] text-muted">{emptyText}</p>

  const shown = expanded ? tags : tags.slice(0, VISIBLE_COUNT)
  const hidden = tags.length - shown.length

  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((tag) => (
        <span key={tag.id} className="flex h-8 items-center gap-1.5 rounded-2xl bg-chip pl-3 pr-0.5 text-[13px] font-medium">
          {tag.name}
          {tag.detail && <b className="font-bold">{tag.detail}</b>}
          {/* 視覺 28px，以負邊距把點擊區擴到 44px */}
          <button
            type="button"
            aria-label={`移除${tag.name}`}
            onClick={() => onRemove(tag.id)}
            className="-my-1.5 flex h-11 w-9 items-center justify-center text-muted"
          >
            <X aria-hidden="true" size={15} strokeWidth={2} />
          </button>
        </span>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex h-8 items-center gap-0.5 rounded-2xl border border-border bg-surface px-3 text-[13px] font-bold text-muted"
        >
          還有 {hidden} 項
          <ChevronDown aria-hidden="true" size={14} />
        </button>
      )}
    </div>
  )
}
