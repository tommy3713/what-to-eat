import { Navigate, Outlet } from 'react-router'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { useAuth } from './AuthProvider'

/** /login：已登入就回首頁 */
export function RedirectIfSignedIn() {
  const auth = useAuth()
  if (auth.status === 'loading') return <FullScreenStatus kind="loading" />
  if (auth.session) return <Navigate to="/" replace />
  return <Outlet />
}
