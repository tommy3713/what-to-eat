import { Navigate, Outlet } from 'react-router'
import { getPushPermission } from '../../lib/push'
import { isStandalone } from '../../lib/standalone'
import { useCurrentProfile } from '../auth/RequireRole'
import { usePushSync } from './use-push-actions'

/** 用餐者主功能的門檻：必須是主畫面 App，且已開啟通知 */
export function DinerGate() {
  const profile = useCurrentProfile()
  usePushSync(profile.id)

  if (!isStandalone()) return <Navigate to="/install" replace />
  if (getPushPermission() !== 'granted') return <Navigate to="/enable-push" replace />
  return <Outlet />
}
