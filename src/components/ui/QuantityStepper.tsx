import clsx from 'clsx'
import { Minus, Plus } from 'lucide-react'
import { stepQuantity } from '../../lib/quantity'

type Props = {
  id?: string
  value: string
  onChange: (value: string) => void
  step: number
  unit: string
  invalid?: boolean
  /** sm：清單列內使用（食材選擇頁） */
  size?: 'md' | 'sm'
  label?: string
}

const STEP_BUTTON = 'flex shrink-0 items-center justify-center border border-border bg-surface active:bg-soft'
const SIZE = {
  md: { button: 'h-12 w-12 rounded-xl', input: 'h-12 min-w-0 flex-1 rounded-xl text-xl' },
  sm: { button: 'h-11 w-11 rounded-[10px]', input: 'h-11 w-[68px] rounded-[10px] text-[17px]' },
}

/** 數量輸入：−／＋ 依 step 增減，也可直接輸入 */
export function QuantityStepper({ id, value, onChange, step, unit, invalid = false, size = 'md', label }: Props) {
  const sz = SIZE[size]
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" aria-label="減少" className={clsx(STEP_BUTTON, sz.button)} onClick={() => onChange(stepQuantity(value, step, -1))}>
        <Minus aria-hidden="true" size={20} strokeWidth={2} />
      </button>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={clsx(
          'border bg-surface text-center font-bold outline-none focus:border-primary',
          sz.input,
          invalid ? 'border-danger' : 'border-border',
        )}
      />
      <button type="button" aria-label="增加" className={clsx(STEP_BUTTON, sz.button)} onClick={() => onChange(stepQuantity(value, step, 1))}>
        <Plus aria-hidden="true" size={20} strokeWidth={2} />
      </button>
      <span className="min-w-5 text-sm text-muted">{unit}</span>
    </div>
  )
}
