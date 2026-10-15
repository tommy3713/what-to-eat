import clsx from 'clsx'
import { Minus, Plus } from 'lucide-react'
import { stepQuantity } from '../../lib/quantity'

type Props = {
  id: string
  value: string
  onChange: (value: string) => void
  step: number
  unit: string
  invalid?: boolean
}

const STEP_BUTTON = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface active:bg-soft'

/** 數量輸入：−／＋ 依 step 增減，也可直接輸入 */
export function QuantityStepper({ id, value, onChange, step, unit, invalid = false }: Props) {
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" aria-label="減少" className={STEP_BUTTON} onClick={() => onChange(stepQuantity(value, step, -1))}>
        <Minus aria-hidden="true" size={20} strokeWidth={2} />
      </button>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        aria-invalid={invalid || undefined}
        className={clsx(
          'h-12 min-w-0 flex-1 rounded-xl border bg-surface text-center text-xl font-bold outline-none focus:border-primary',
          invalid ? 'border-danger' : 'border-border',
        )}
      />
      <button type="button" aria-label="增加" className={STEP_BUTTON} onClick={() => onChange(stepQuantity(value, step, 1))}>
        <Plus aria-hidden="true" size={20} strokeWidth={2} />
      </button>
      <span className="min-w-5 text-sm text-muted">{unit}</span>
    </div>
  )
}
