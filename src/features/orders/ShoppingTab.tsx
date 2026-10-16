import { Copy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { formatQuantity } from '../../lib/quantity'
import type { ShoppingItem } from '../../lib/shopping'
import { shoppingText } from '../../lib/shopping'

function usedInText(item: ShoppingItem): string {
  const parts = item.isSeasoning
    ? item.usedIn.map((u) => u.recipeName)
    : item.usedIn.map((u) => (item.usedIn.length > 1 ? `${u.recipeName} ${formatQuantity(u.quantity)}` : u.recipeName))
  return `用在：${parts.join('、')}`
}

function ShoppingCard({ item }: { item: ShoppingItem }) {
  const { ingredient } = item
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2 text-lg font-bold">
          {ingredient.name}
          {item.isSeasoning && (
            <span className="rounded-md bg-chip px-1.5 py-px text-[11px] font-medium text-muted">調味料</span>
          )}
        </span>
        <span className="text-[13px] text-muted">
          {item.isSeasoning
            ? '冰箱沒有'
            : `需 ${formatQuantity(item.need)} ${ingredient.unit}・庫存 ${item.have > 0 ? `${formatQuantity(item.have)} ${ingredient.unit}` : '0'}`}
        </span>
        <span className="text-xs text-muted">{usedInText(item)}</span>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className="text-lg font-bold text-danger-ink">
          {item.isSeasoning ? '要買' : `買 ${formatQuantity(item.buy)} ${ingredient.unit}`}
        </span>
        <Link
          to={`/chef/inventory/new?ingredient_id=${ingredient.id}&from=shopping`}
          className="flex h-11 items-center"
          aria-label={`${ingredient.name}買好了，入庫`}
        >
          <span className="flex h-9 items-center rounded-[10px] bg-primary px-3.5 text-[13px] font-bold text-white">
            買好了・入庫
          </span>
        </Link>
      </div>
    </li>
  )
}

/** 「待買」分頁（SPEC §5.10）：依待做的菜與庫存即時計算；入庫後自動消失 */
export function ShoppingTab({ items }: { items: readonly ShoppingItem[] }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copyList() {
    try {
      await navigator.clipboard.writeText(shoppingText(items))
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-5 mt-4 rounded-2xl border border-border bg-surface px-4 py-8 text-center">
        <p className="text-[15px] font-bold">目前不用買東西</p>
        <p className="mt-1 text-sm text-muted">點的菜冰箱都夠，或還沒有人點餐。</p>
      </div>
    )
  }

  return (
    <>
      <p className="mx-5 mt-3 text-[13px] leading-relaxed text-muted">
        依目前點的菜和冰箱庫存計算。買回來入庫後，該項會自動從清單消失。
      </p>
      <ul className="mx-5 mt-3 flex flex-col gap-2.5">
        {items.map((item) => (
          <ShoppingCard key={item.ingredient.id} item={item} />
        ))}
      </ul>
      <div className="mx-5 mt-4 flex flex-col gap-2">
        <Button variant="outline" icon={<Copy aria-hidden="true" size={18} />} onClick={() => void copyList()}>
          複製清單（貼到備忘錄或 LINE）
        </Button>
        {copy !== 'idle' && (
          <p role="status" className={copy === 'copied' ? 'text-center text-[13px] text-ok-ink' : 'text-center text-[13px] text-danger-ink'}>
            {copy === 'copied' ? '已複製，可以貼上了' : '複製失敗，請再試一次'}
          </p>
        )}
      </div>
    </>
  )
}
