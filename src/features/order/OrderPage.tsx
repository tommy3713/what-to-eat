import { CookingPot } from 'lucide-react'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { useCurrentProfile } from '../auth/RequireRole'
import { useOrderRealtime } from '../orders/use-order-realtime'
import { useLatestSession, useProfiles, useSessionItems } from '../orders/use-orders'
import { DinerClosedView } from './DinerClosedView'
import { DinerOrderView } from './DinerOrderView'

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
  const profiles = useProfiles()

  const error = latest.isError || items.isError || profiles.isError
  if (error) {
    return (
      <FullScreenStatus
        kind="error"
        message="讀取菜單失敗，請檢查網路。"
        onRetry={() => {
          void latest.refetch()
          void items.refetch()
          void profiles.refetch()
        }}
      />
    )
  }
  if (latest.isPending || (session && items.isPending) || profiles.isPending) return <FullScreenStatus kind="loading" />
  if (!session) return <NoSession />

  if (session.closed_at) return <DinerClosedView session={session} items={items.data ?? []} me={profile.id} />
  return <DinerOrderView session={session} items={items.data ?? []} names={profiles.data.names} me={profile.id} />
}
