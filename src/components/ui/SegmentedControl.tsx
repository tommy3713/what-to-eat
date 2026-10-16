import clsx from 'clsx'

type Props<T extends string> = {
  options: readonly { value: T; label: string; badge?: number }[]
  value: T
  onChange: (value: T) => void
  label: string
}

/** 分段控制（例：全部／可做／缺料）；badge 大於 0 時在標籤旁顯示數字 */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-11 gap-1 rounded-xl bg-soft p-1">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={clsx(
              'flex flex-1 items-center justify-center gap-1.5 rounded-[9px] text-sm',
              selected ? 'bg-surface font-bold text-text' : 'font-medium text-muted',
            )}
          >
            {option.label}
            {option.badge !== undefined && option.badge > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-text">
                {option.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
