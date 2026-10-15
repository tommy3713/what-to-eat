import { Outlet } from 'react-router'
import { ChefTabBar } from '../../components/ui/ChefTabBar'

/** 廚師端：內容區＋底部分頁列 */
export function ChefLayout() {
  return (
    <div className="flex min-h-dvh flex-col pt-safe-top">
      <main className="flex-1 pb-6">
        <Outlet />
      </main>
      <ChefTabBar />
    </div>
  )
}
