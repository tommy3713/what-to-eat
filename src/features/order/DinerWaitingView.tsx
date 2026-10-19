import { Check, Hourglass } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import type { MenuEntry } from '../../lib/order-session'
import type { OrderItem, OrderSession } from '../orders/use-orders'

type Props = {
  session: OrderSession
  items: readonly OrderItem[]
  me: string
  /** 回覆的是「不點」（D20） */
  skipped: boolean
  onEdit: () => void
}

function DishList({ title, entries }: { title: string; entries: readonly MenuEntry[] }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[13px] font-bold text-muted">{title}</span>
      <ul className="flex flex-col gap-3">
        {entries.map((entry) => (
          <li key={entry.recipe_id} className="flex items-center gap-2.5 border-t border-divider pt-3 first:border-t-0 first:pt-0">
            <Check aria-hidden="true" size={20} strokeWidth={2.2} />
            <span className="text-[17px] font-bold">{entry.name}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SkipRow({ title, label }: { title: string; label: string }) {
  return (
    <div className="flex items-center justify-between border-t border-divider pt-3 first:border-t-0 first:pt-0">
      <span className="text-[13px] font-bold text-muted">{title}</span>
      <span className="text-sm text-muted">{label}</span>
    </div>
  )
}

/** 點好了（或回覆不點）、等廚師確認（SPEC §5.7、D20）：列出自己點的菜，可回去修改；pick 與 fixed 共用 */
export function DinerWaitingView({ session, items, me, skipped, onEdit }: Props) {
  const fixed = session.mode === 'fixed'
  const mine = new Set(items.filter((i) => i.diner_id === me).map((i) => i.recipe_id))
  const myEntries = session.menu.filter((m) => !m.chef_pick && mine.has(m.recipe_id))
  const chefPicks = session.menu.filter((m) => m.chef_pick)

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-safe-top">
      <div className="mt-[90px] flex flex-col items-center gap-3.5 text-center">
        <span aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-tint text-primary">
          <Hourglass size={44} strokeWidth={1.8} />
        </span>
        <h1 className="mt-3.5 text-[28px] font-bold">
          {skipped ? (fixed ? '好，就吃這些' : '好，這餐不點') : fixed ? '加點好了' : '點好了'}
        </h1>
        <p className="text-base leading-relaxed text-muted">
          {skipped ? (
            <>
              已告訴廚師你{fixed ? '不加點' : '這餐不點'}。
              <br />
              廚師確認菜單後，這裡會自動更新。
            </>
          ) : (
            <>
              等廚師確認今天的菜單，
              <br />
              確認後這裡會自動更新。
            </>
          )}
        </p>
      </div>

      <div className="mt-9 flex flex-col gap-5 rounded-[18px] border border-border bg-surface px-5 py-[18px]">
        {fixed && chefPicks.length > 0 && <DishList title="廚師決定的" entries={chefPicks} />}
        {skipped ? (
          <SkipRow title={fixed ? '你加點的' : '你點的'} label={fixed ? '不加點' : '這餐不點'} />
        ) : (
          <DishList title={fixed ? `你加點的・${myEntries.length} 道` : `你點的・${myEntries.length} 道`} entries={myEntries} />
        )}
      </div>

      <Button variant="outline" className="mt-5" onClick={onEdit}>
        {skipped ? (fixed ? '我想加點' : '我想點餐') : fixed ? '修改加點' : '修改點餐'}
      </Button>
      <p className="mt-3 text-center text-[13px] leading-relaxed text-muted">廚師確認前都可以改。</p>
    </main>
  )
}
