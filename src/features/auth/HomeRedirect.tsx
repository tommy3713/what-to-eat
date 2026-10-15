import { Navigate } from 'react-router'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { useAuth } from './AuthProvider'
import { useProfile } from './use-profile'

/** 登入後依 role 導向：chef → /chef，diner → /order */
export function HomeRedirect() {
  const auth = useAuth()
  const userId = auth.status === 'ready' ? auth.session?.user.id : undefined
  const profile = useProfile(userId)

  if (auth.status === 'loading') return <FullScreenStatus kind="loading" />
  if (!auth.session) return <Navigate to="/login" replace />
  if (profile.isPending) return <FullScreenStatus kind="loading" />
  if (profile.isError) {
    return (
      <FullScreenStatus kind="error" message="讀取帳號資料失敗，請檢查網路。" onRetry={() => void profile.refetch()} />
    )
  }
  if (!profile.data) {
    return <FullScreenStatus kind="error" message="找不到你的帳號資料，請聯絡廚師。" />
  }
  return <Navigate to={profile.data.role === 'chef' ? '/chef' : '/order'} replace />
}
