import { CookingPot } from 'lucide-react'
import { useState } from 'react'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { useCurrentProfile } from '../auth/RequireRole'
import { useOrderRealtime } from '../orders/use-order-realtime'
import { useLatestSession, useProfiles, useSessionItems, useSessionSkips } from '../orders/use-orders'
import { DinerClosedView } from './DinerClosedView'
import { DinerOrderView } from './DinerOrderView'
import { DinerWaitingView } from './DinerWaitingView'

function NoSession() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-8 pb-safe-bottom pt-safe-top text-center">
      <span aria-hidden="true" className="flex h-28 w-28 items-center justify-center rounded-full bg-soft">
        <CookingPot size={60} strokeWidth={1.5} />
      </span>
      <h1 className="mt-7 text-[26px] font-bold">廚師還沒開單</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">
        開單時手機會跳出通知，
        <br />
        現在不用做任何事。
      </p>
    </main>
  )
}

/** /order：尚未開單／進行中（pick 或 fixed）／已結束，Realtime 即時切換 */
export function OrderPage() {
  const profile = useCurrentProfile()
  useOrderRealtime()
  const latest = useLatestSession()
  const session = latest.data ?? null
  const items = useSessionItems(session?.id)
  const skips = useSessionSkips(session?.id)
  const profiles = useProfiles()
  // 正在修改哪一張單的點餐；換了新單自然失效
  const [editingSession, setEditingSession] = useState<string | null>(null)

  const error = latest.isError || items.isError || skips.isError || profiles.isError
  if (error) {
    return (
      <FullScreenStatus
        kind="error"
        message="讀取菜單失敗，請檢查網路。"
        onRetry={() => {
          void latest.refetch()
          void items.refetch()
          void skips.refetch()
          void profiles.refetch()
        }}
      />
    )
  }
  if (latest.isPending || (session && (items.isPending || skips.isPending)) || profiles.isPending) {
    return <FullScreenStatus kind="loading" />
  }
  if (!session) return <NoSession />

  if (session.closed_at) return <DinerClosedView session={session} items={items.data ?? []} me={profile.id} />
  const orderItems = items.data ?? []
  const ordered = orderItems.some((i) => i.diner_id === profile.id)
  const skipped = !ordered && (skips.data ?? []).some((s) => s.diner_id === profile.id)
  const replied = ordered || skipped
  const editing = editingSession === session.id
  // 自己已回覆（有點或不點）、還沒結束：預設停在等待確認畫面（SPEC §5.7、D20）
  if (replied && !editing) {
    return (
      <DinerWaitingView
        session={session}
        items={orderItems}
        me={profile.id}
        skipped={skipped}
        onEdit={() => setEditingSession(session.id)}
      />
    )
  }
  return (
    <DinerOrderView
      session={session}
      items={orderItems}
      names={profiles.data.names}
      me={profile.id}
      onSubmitted={() => setEditingSession(null)}
      skipped={skipped}
      onCancelEdit={replied ? () => setEditingSession(null) : undefined}
    />
  )
}
