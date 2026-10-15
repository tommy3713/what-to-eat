import clsx from 'clsx'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  name: string
  checked: boolean
  onToggle: () => void
  /** 右側說明（庫存、冰箱有沒有） */
  aside: ReactNode
  /** 勾選後展開的內容（數量） */
  children?: ReactNode
}

/** 選擇頁的一列：勾選框＋名稱＋右側說明 */
export function PickerRow({ name, checked, onToggle, aside, children }: Props) {
  return (
    <li className="border-t border-divider first:border-t-0">
      <label className="flex min-h-[52px] cursor-pointer items-center gap-3.5 px-4">
        <input type="checkbox" checked={checked} onChange={onToggle} className="peer sr-only" />
        <span
          aria-hidden="true"
          className={clsx(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] peer-focus-visible:ring-2 peer-focus-visible:ring-primary',
            checked ? 'bg-primary text-white' : 'border-2 border-border',
          )}
        >
          {checked && <Check size={16} strokeWidth={3} />}
        </span>
        <span className={clsx('flex-1 text-base', checked && 'font-bold')}>{name}</span>
        <span className="text-xs">{aside}</span>
      </label>
      {children && <div className="pb-3 pl-[54px] pr-4">{children}</div>}
    </li>
  )
}
