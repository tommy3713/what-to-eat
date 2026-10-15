import { createContext, useContext } from 'react'
import { Navigate, Outlet } from 'react-router'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import type { Enums } from '../../types/database'
import { useAuth } from './AuthProvider'
import { useProfile } from './use-profile'
import type { Profile } from './use-profile'

const ProfileContext = createContext<Profile | null>(null)

/** 在 RequireRole 之內取得目前登入者的 profile */
export function useCurrentProfile(): Profile {
  const profile = useContext(ProfileContext)
  if (!profile) throw new Error('useCurrentProfile 必須在 RequireRole 之內使用')
  return profile
}

/** 已登入且身分相符才放行；未登入導向 /login，身分不符導回首頁 */
export function RequireRole({ role }: { role: Enums<'user_role'> }) {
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
  if (profile.data.role !== role) return <Navigate to="/" replace />

  return (
    <ProfileContext.Provider value={profile.data}>
      <Outlet />
    </ProfileContext.Provider>
  )
}
