import clsx from 'clsx'

type Props<T extends string> = {
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  label: string
}

/** 水平捲動的單選膠囊列 */
export function FilterChips<T extends string>({ options, value, onChange, label }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
      {options.map((option) => {
        const selected = option === value
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className="flex h-11 shrink-0 items-center"
          >
            <span
              className={clsx(
                'flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[13px]',
                selected ? 'bg-primary font-bold text-white' : 'border border-border bg-surface text-text',
              )}
            >
              {option}
            </span>
          </button>
        )
      })}
    </div>
  )
}
