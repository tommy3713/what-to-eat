import clsx from 'clsx'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { Button } from '../../components/ui/Button'
import { ShortChip } from './Chips'
import type { OrderOverview } from './use-order-overview'
import { useConfirmMenu } from './use-orders'

/** 候選菜的來源說明：你決定／你決定・老婆也點／老婆、媽媽點 */
function sourceLabel(chefPick: boolean, names: string[]): string {
  if (chefPick) return names.length > 0 ? `你決定・${names.join('、')}也點` : '你決定'
  return `${names.join('、')}點`
}

function errorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null
  if (code === '55000') return '點餐已經結束了。'
  if (code === '22023') return '有菜不在候選內，請關掉面板重新整理後再試。'
  return '確認失敗，請再試一次。'
}

/** 確認今日菜單（SPEC §5.8）：候選菜預設全選，可取消，至少 1 道 */
export function ConfirmMenuSheet({ overview, onClose }: { overview: OrderOverview; onClose: () => void }) {
  const confirm = useConfirmMenu()
  const [checked, setChecked] = useState<ReadonlySet<string>>(
    () => new Set(overview.candidates.map((c) => c.recipe_id)),
  )
  const session = overview.session

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function submit() {
    if (!session) return
    const recipeIds = overview.candidates.map((c) => c.recipe_id).filter((id) => checked.has(id))
    confirm.mutate({ sessionId: session.id, recipeIds }, { onSuccess: onClose })
  }

  return (
    <BottomSheet title="確認今日菜單" subtitle="已勾選你原本決定的和家人點的菜，可再調整" onClose={onClose}>
      <ul className="flex flex-col">
        {overview.candidates.map((entry) => {
          const selected = checked.has(entry.recipe_id)
          const missing = overview.missingNames(entry)
          return (
            <li key={entry.recipe_id} className="border-t border-border">
              <button
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={() => toggle(entry.recipe_id)}
                className="flex min-h-[44px] w-full items-center gap-3 py-2.5 text-left"
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                    selected ? 'bg-primary text-white' : 'border-2 border-border',
                  )}
                >
                  {selected && <Check size={16} strokeWidth={2.6} />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={clsx('text-base font-bold', !selected && 'text-muted')}>{entry.name}</span>
                  <span className="text-[13px] text-muted">
                    {sourceLabel(entry.chef_pick, overview.dinerNames(entry.recipe_id))}
                  </span>
                </span>
                {missing && <ShortChip />}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-[13px] leading-normal text-muted">
        確認後會結束點餐，家人會看到最終菜單；沒選的菜會顯示「這次沒做」。
      </p>
      {confirm.isError && (
        <p role="alert" className="text-[13px] text-danger-ink">
          {errorMessage(confirm.error)}
        </p>
      )}
      <Button disabled={checked.size === 0} loading={confirm.isPending} onClick={submit}>
        {checked.size === 0 ? '至少選 1 道' : `確認，今天做 ${checked.size} 道`}
      </Button>
    </BottomSheet>
  )
}
