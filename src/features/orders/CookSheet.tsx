import clsx from 'clsx'
import { useState } from 'react'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { Button } from '../../components/ui/Button'
import { formatShortDate } from '../../lib/date'
import { fefoPrefill } from '../../lib/fefo'
import { formatQuantity } from '../../lib/quantity'
import type { InventoryItem } from '../inventory/use-inventory'
import type { RecipeWithStatus } from '../recipes/recipe-status'
import { useConfirmCook } from './use-orders'

type Props = {
  sessionId: string
  recipe: RecipeWithStatus
  inventory: readonly InventoryItem[]
  today: string
  onClose: () => void
}

type Row = { batch: InventoryItem }
type Line = { name: string; unit: string; need: number; short: number; rows: Row[] }

/** 扣除量：可為 0，不可超過該批次庫存 */
function parseAmount(input: string, max: number): number | null {
  const trimmed = input.trim()
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null
  const value = Number(trimmed)
  return value <= max ? value : null
}

function errorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null
  if (code === '55000') return '這道菜已經扣過了，或不在今日菜單內。'
  return '扣除失敗，請再試一次。'
}

/** 做好了 → 確認扣除（SPEC §5.9）：依先到期先扣預填，只含非調味料，可逐項微調 */
export function CookSheet({ sessionId, recipe, inventory, today, onClose }: Props) {
  const cook = useConfirmCook()

  // 開啟當下預填一次；之後的微調不受庫存重新讀取影響
  const [{ lines, initial }] = useState(() => {
    const amounts: Record<string, string> = {}
    const result: Line[] = recipe.lines
      .filter((l) => !l.ingredient.is_seasoning)
      .map(({ ingredient, quantity }) => {
        const batches = inventory.filter((b) => b.ingredient_id === ingredient.id)
        const prefill = fefoPrefill(quantity ?? 0, batches, today)
        const rows = prefill.allocations.flatMap((a): Row[] => {
          const batch = batches.find((b) => b.id === a.batchId)
          if (!batch) return []
          amounts[batch.id] = formatQuantity(a.amount)
          return [{ batch }]
        })
        return { name: ingredient.name, unit: ingredient.unit, need: quantity ?? 0, short: prefill.short, rows }
      })
    return { lines: result, initial: amounts }
  })
  const [amounts, setAmounts] = useState(initial)

  const seasonings = recipe.lines.filter((l) => l.ingredient.is_seasoning).map((l) => l.ingredient.name)
  const rows = lines.flatMap((l) => l.rows)
  const invalid = rows.some(({ batch }) => parseAmount(amounts[batch.id] ?? '', batch.quantity) === null)

  function submit() {
    const deductions = rows.map(({ batch }) => ({
      inventory_item_id: batch.id,
      amount: parseAmount(amounts[batch.id] ?? '', batch.quantity) ?? 0,
    }))
    cook.mutate({ sessionId, recipeId: recipe.id, deductions }, { onSuccess: onClose })
  }

  return (
    <BottomSheet title={`${recipe.name}　做好了`} subtitle="已依「先到期先扣」預填，可直接微調數量" onClose={onClose}>
      {lines.length === 0 ? (
        <p className="rounded-[14px] bg-bg px-3.5 py-3 text-sm text-muted">這道菜沒有要扣的主要食材。</p>
      ) : (
        <div className="flex flex-col rounded-[14px] bg-bg px-3.5 py-1">
          {lines.map((line) => (
            <div key={line.name} className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0">
              <div className="flex items-baseline justify-between">
                <span className="text-[15px] font-bold">{line.name}</span>
                <span className="text-xs text-muted">
                  需 {formatQuantity(line.need)} {line.unit}
                </span>
              </div>
              {line.rows.length === 0 && <span className="text-[13px] text-muted">冰箱沒有，不會扣</span>}
              {line.rows.map(({ batch }) => {
                const value = amounts[batch.id] ?? ''
                const bad = parseAmount(value, batch.quantity) === null
                return (
                  <label key={batch.id} className="flex items-center gap-2.5">
                    <span className="flex-1 text-[13px] text-muted">
                      {formatShortDate(batch.expires_on, today)} 到期・庫存 {formatQuantity(batch.quantity)} {line.unit}
                    </span>
                    <input
                      inputMode="decimal"
                      value={value}
                      onChange={(e) => setAmounts((prev) => ({ ...prev, [batch.id]: e.target.value }))}
                      aria-label={`${line.name}扣除量`}
                      aria-invalid={bad || undefined}
                      className={clsx(
                        'h-10 w-16 rounded-[10px] border bg-surface text-center text-[15px] font-bold outline-none',
                        bad ? 'border-danger' : 'border-primary',
                      )}
                    />
                    <span className="w-6 text-[13px] text-muted">{line.unit}</span>
                  </label>
                )
              })}
              {line.short > 0 && (
                <span className="text-[13px] font-medium text-danger-ink">
                  庫存不足，差 {formatQuantity(line.short)} {line.unit}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
      {seasonings.length > 0 && (
        <span className="text-[13px] text-muted">{seasonings.join('、')}為調味料，不扣庫存。</span>
      )}
      {invalid && (
        <p role="alert" className="text-[13px] text-danger-ink">
          扣除量要是 0 以上的數字，而且不能超過該批庫存。
        </p>
      )}
      {cook.isError && (
        <p role="alert" className="text-[13px] text-danger-ink">
          {errorMessage(cook.error)}
        </p>
      )}
      <div className="flex gap-2.5">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          取消
        </Button>
        <Button className="flex-[2]" disabled={invalid} loading={cook.isPending} onClick={submit}>
          確認扣除
        </Button>
      </div>
    </BottomSheet>
  )
}
