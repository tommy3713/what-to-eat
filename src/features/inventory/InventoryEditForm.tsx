import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { BottomBar } from '../../components/ui/BottomBar'
import { Button } from '../../components/ui/Button'
import { formatQuantity, parseQuantity } from '../../lib/quantity'
import { BatchFields } from './BatchFields'
import type { InventoryItem } from './use-inventory'
import { useDeleteInventory, useUpdateInventory } from './use-inventory'
import { useToday } from './use-today'

export function InventoryEditForm({ item }: { item: InventoryItem }) {
  const today = useToday()
  const navigate = useNavigate()
  const update = useUpdateInventory()
  const remove = useDeleteInventory()

  const [quantity, setQuantity] = useState(formatQuantity(item.quantity))
  const [purchasedOn, setPurchasedOn] = useState(item.purchased_on)
  const [expiresOn, setExpiresOn] = useState(item.expires_on)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const parsedQuantity = parseQuantity(quantity)
  const valid = parsedQuantity !== null && purchasedOn !== '' && expiresOn !== ''
  const busy = update.isPending || remove.isPending

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    update.mutate(
      { id: item.id, values: { quantity: parsedQuantity, purchased_on: purchasedOn, expires_on: expiresOn } },
      { onSuccess: () => navigate('/chef/inventory') },
    )
  }

  function handleDelete() {
    remove.mutate(item.id, { onSuccess: () => navigate('/chef/inventory', { replace: true }) })
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-dvh flex-col pt-safe-top">
      <BackHeader title="編輯庫存" to="/chef/inventory" backLabel="返回冰箱" />

      <div className="flex-1 pb-6">
        <div className="mx-5 mt-3 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold">{item.ingredient.name}</span>
            <span className="text-xs text-muted">
              {item.ingredient.category}・單位 {item.ingredient.unit}
            </span>
          </div>
          <BatchFields
            unit={item.ingredient.unit}
            quantity={quantity}
            onQuantity={setQuantity}
            quantityInvalid={parsedQuantity === null}
            purchasedOn={purchasedOn}
            onPurchasedOn={setPurchasedOn}
            expiresOn={expiresOn}
            onExpiresOn={setExpiresOn}
            today={today}
          />
        </div>

        <div className="mx-5 mt-6 flex flex-col gap-2">
          {confirmingDelete ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-danger-soft p-4">
              <p className="text-sm font-bold text-danger-ink">確定要刪除這批{item.ingredient.name}嗎？</p>
              <div className="flex gap-2">
                <Button variant="soft" disabled={busy} onClick={() => setConfirmingDelete(false)}>
                  取消
                </Button>
                <Button variant="danger" loading={remove.isPending} onClick={handleDelete}>
                  {remove.isPending ? '刪除中…' : '刪除'}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="soft-danger" disabled={busy} onClick={() => setConfirmingDelete(true)}>
              刪除這批
            </Button>
          )}
          {remove.isError && (
            <p role="alert" className="text-[13px] text-danger-ink">
              刪除失敗，請再試一次。
            </p>
          )}
        </div>
      </div>

      <BottomBar>
        {update.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            儲存失敗，請再試一次。
          </p>
        )}
        <Button type="submit" disabled={!valid || busy} loading={update.isPending}>
          {update.isPending ? '儲存中…' : '儲存'}
        </Button>
      </BottomBar>
    </form>
  )
}
