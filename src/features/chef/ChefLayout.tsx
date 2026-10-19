import { Outlet } from 'react-router'
import { ChefTabBar } from '../../components/ui/ChefTabBar'
import { useCurrentProfile } from '../auth/RequireRole'
import { usePushSync } from '../push/use-push-actions'

/** 廚師端：內容區＋底部分頁列；開啟過通知的話，每次開啟 App 同步推播訂閱（D20） */
export function ChefLayout() {
  const profile = useCurrentProfile()
  usePushSync(profile.id)

  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      <main className="flex-1 pb-6">
        <Outlet />
      </main>
      <ChefTabBar />
    </div>
  )
}
