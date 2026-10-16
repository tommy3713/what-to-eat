import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { InlineStatus } from '../../components/ui/InlineStatus'
import { addDays } from '../../lib/date'
import { parseQuantity } from '../../lib/quantity'
import { BatchFields } from './BatchFields'
import { IngredientForm } from './IngredientForm'
import { IngredientPicker } from './IngredientPicker'
import type { Ingredient } from './use-ingredients'
import { useIngredients } from './use-ingredients'
import { useAddInventory } from './use-inventory'
import { useToday } from './use-today'

type Mode = { kind: 'stock' } | { kind: 'ingredient'; editing?: Ingredient; name?: string }

function defaultExpiry(ingredient: Ingredient | undefined, purchasedOn: string): string {
  const days = ingredient?.default_shelf_life_days
  return days == null || purchasedOn === '' ? '' : addDays(purchasedOn, days)
}

/** /chef/inventory/new：選品項 → 數量 → 期限依預設天數自動帶入，可改 */
export function InventoryNewPage() {
  const today = useToday()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const ingredients = useIngredients()
  const add = useAddInventory()
  // 從待買清單「買好了・入庫」進來的，存好或返回都回到待買分頁
  const fromShopping = searchParams.get('from') === 'shopping'
  const returnTo = fromShopping ? '/chef/orders?tab=shopping' : '/chef/inventory'

  const [mode, setMode] = useState<Mode>({ kind: 'stock' })
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('ingredient_id'))
  // 選好品項後清單收成一行；按「換一個」才展開
  const [picking, setPicking] = useState(false)
  const [quantity, setQuantity] = useState('')
  const [quantityTouched, setQuantityTouched] = useState(false)
  const [purchasedOn, setPurchasedOn] = useState(today)
  const [expiresOn, setExpiresOn] = useState<string | null>(null)

  const selected = ingredients.data?.find((i) => i.id === selectedId)
  // 尚未手動改過期限時，一律依購買日＋預設天數帶入
  const autoExpiry = expiresOn === null
  const effectiveExpiry = expiresOn ?? defaultExpiry(selected, purchasedOn)
  const parsedQuantity = parseQuantity(quantity)
  const valid = selected !== undefined && parsedQuantity !== null && purchasedOn !== '' && effectiveExpiry !== ''

  function select(ingredient: Ingredient) {
    setPicking(false)
    if (ingredient.id === selectedId) return
    setSelectedId(ingredient.id)
    setQuantity('')
    setQuantityTouched(false)
    setExpiresOn(null)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) {
      setQuantityTouched(true)
      return
    }
    add.mutate(
      { ingredient_id: selected.id, quantity: parsedQuantity, purchased_on: purchasedOn, expires_on: effectiveExpiry },
      { onSuccess: () => navigate(returnTo) },
    )
  }

  if (mode.kind === 'ingredient') {
    return (
      <IngredientForm
        ingredient={mode.editing}
        initial={{ name: mode.name }}
        onCancel={() => setMode({ kind: 'stock' })}
        onDone={(saved) => {
          setMode({ kind: 'stock' })
          setSelectedId(saved.id)
          setPicking(false)
          setExpiresOn(null)
        }}
      />
    )
  }

  const shelfLife = selected?.default_shelf_life_days
  const hint = !selected
    ? null
    : !autoExpiry
      ? null
      : shelfLife == null
        ? '這個品項沒有預設保存天數，請選擇有效期限'
        : `依預設 ${shelfLife} 天自動帶入，可直接修改`

  return (
    <form onSubmit={handleSubmit} className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader title="入庫" to={returnTo} backLabel={fromShopping ? '返回待買' : '返回冰箱'} />

      <div className="flex-1 pb-6">
        <h2 className="mx-5 mt-3 text-[13px] font-bold text-muted">① 選品項</h2>
        <div className="mt-2">
          {ingredients.isPending ? (
            <div className="mx-5">
              <InlineStatus kind="loading" />
            </div>
          ) : ingredients.isError ? (
            <div className="mx-5">
              <InlineStatus kind="error" message="讀取品項失敗。" onRetry={() => void ingredients.refetch()} />
            </div>
          ) : selected && !picking ? (
            <div className="mx-5 flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-surface py-2 pl-4 pr-1">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[13px] text-muted">已選</span>
                <span className="truncate text-base font-bold">
                  {selected.name}
                  <span className="ml-2 text-xs font-normal text-muted">
                    {selected.category}・{selected.unit}
                  </span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPicking(true)}
                className="flex h-11 shrink-0 items-center px-3 text-sm font-bold text-primary"
              >
                換一個
              </button>
            </div>
          ) : (
            <IngredientPicker
              ingredients={ingredients.data}
              selectedId={selectedId}
              onSelect={select}
              onAdd={(name) => setMode({ kind: 'ingredient', name })}
            />
          )}
        </div>

        <h2 className="mx-5 mt-5 text-[13px] font-bold text-muted">② 數量與日期</h2>
        {selected ? (
          <div className="mx-5 mt-2 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-bold">{selected.name}</span>
              <span className="flex items-center gap-1 text-xs text-muted">
                {selected.category}・單位 {selected.unit}
                <button
                  type="button"
                  onClick={() => setMode({ kind: 'ingredient', editing: selected })}
                  className="-my-3 flex min-h-[44px] items-center px-2 font-bold text-text underline"
                >
                  編輯品項
                </button>
              </span>
            </div>
            <BatchFields
              unit={selected.unit}
              quantity={quantity}
              onQuantity={(v) => {
                setQuantity(v)
                setQuantityTouched(true)
              }}
              quantityInvalid={quantityTouched && parsedQuantity === null}
              purchasedOn={purchasedOn}
              onPurchasedOn={setPurchasedOn}
              expiresOn={effectiveExpiry}
              onExpiresOn={setExpiresOn}
              today={today}
              hint={hint}
            />
          </div>
        ) : (
          <p className="mx-5 mt-2 rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
            先從上面選一個品項
          </p>
        )}
      </div>

      <BottomBar>
        {add.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            入庫失敗，請再試一次。
          </p>
        )}
        <Button type="submit" disabled={!selected} loading={add.isPending}>
          {add.isPending ? '加入中…' : '加入冰箱'}
        </Button>
      </BottomBar>
    </form>
  )
}
