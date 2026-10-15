import clsx from 'clsx'

type Props<T extends string> = {
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
}

/** 分段控制（例：全部／可做／缺料） */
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
              'flex-1 rounded-[9px] text-sm',
              selected ? 'bg-surface font-bold text-text' : 'font-medium text-muted',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
