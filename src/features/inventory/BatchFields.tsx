import clsx from 'clsx'
import type { ReactNode } from 'react'
import { QuantityStepper } from '../../components/ui/QuantityStepper'
import { quantityStep } from '../../lib/quantity'
import { ExpiryBadge } from './ExpiryBadge'

type Props = {
  unit: string
  quantity: string
  onQuantity: (value: string) => void
  quantityInvalid: boolean
  purchasedOn: string
  onPurchasedOn: (value: string) => void
  expiresOn: string
  onExpiresOn: (value: string) => void
  today: string
  /** 期限下方的說明，例如「依預設 3 天自動帶入」 */
  hint?: ReactNode
}

const DATE_INPUT =
  'h-12 w-full min-w-0 appearance-none rounded-xl border bg-surface px-3 text-base outline-none focus:border-primary'

/** 批次的數量與日期欄位（入庫與編輯共用） */
export function BatchFields(props: Props) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="batch-qty" className="text-[13px] font-medium text-muted">
          數量
        </label>
        <QuantityStepper
          id="batch-qty"
          value={props.quantity}
          onChange={props.onQuantity}
          step={quantityStep(props.unit)}
          unit={props.unit}
          invalid={props.quantityInvalid}
        />
        {props.quantityInvalid && <span className="text-[13px] text-danger-ink">請輸入大於 0 的數量</span>}
      </div>

      <div className="flex gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor="batch-purchased" className="text-[13px] font-medium text-muted">
            購買日期
          </label>
          <input
            id="batch-purchased"
            type="date"
            required
            value={props.purchasedOn}
            onChange={(e) => props.onPurchasedOn(e.target.value)}
            className={clsx(DATE_INPUT, 'border-border')}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor="batch-expires" className="text-[13px] font-medium text-muted">
            有效期限
          </label>
          <input
            id="batch-expires"
            type="date"
            required
            value={props.expiresOn}
            onChange={(e) => props.onExpiresOn(e.target.value)}
            className={clsx(DATE_INPUT, 'border-primary font-bold')}
          />
        </div>
      </div>

      {(props.expiresOn || props.hint) && (
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
          {props.expiresOn && <ExpiryBadge expiresOn={props.expiresOn} today={props.today} />}
          {props.hint}
        </div>
      )}
    </>
  )
}
