import { Bell } from 'lucide-react'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { IconBadge } from '../../components/ui/IconBadge'
import { Notice } from '../../components/ui/Notice'
import { getPushPermission } from '../../lib/push'
import { isStandalone } from '../../lib/standalone'
import { useCurrentProfile } from '../auth/RequireRole'
import { useEnablePush } from './use-push-actions'

/** /enable-push：由使用者點擊按鈕才請求通知權限 */
export function EnablePushPage() {
  const profile = useCurrentProfile()
  const [permission, setPermission] = useState(getPushPermission)
  const enable = useEnablePush(profile.id)

  if (!isStandalone()) return <Navigate to="/install" replace />
  if (permission === 'granted' && !enable.isPending && !enable.isError) {
    return <Navigate to="/order" replace />
  }

  const denied = permission === 'denied'

  function handleClick() {
    enable.mutate(undefined, { onSettled: () => setPermission(getPushPermission()) })
  }

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-[max(env(safe-area-inset-bottom),40px)] pt-safe-top">
      <div className="mt-[110px] flex flex-col items-center gap-3.5 text-center">
        <IconBadge size="lg">
          <Bell size={52} strokeWidth={1.7} />
        </IconBadge>
        <h1 className="mt-3.5 text-[28px] font-bold">開啟通知</h1>
        <p className="text-base leading-relaxed text-muted">
          廚師問「這餐想吃什麼？」的時候，
          <br />
          你的手機會跳出通知，點開就能點餐。
        </p>
      </div>

      {permission === 'unsupported' ? (
        <Notice tone="danger" title="這支手機目前無法開啟通知" className="mt-10">
          請確認 iPhone 是 iOS 16.4 以上，並且是從主畫面的圖示開啟這個 App。
        </Notice>
      ) : (
        <>
          <Button className="mt-10 min-h-[60px] rounded-2xl text-lg" loading={enable.isPending} onClick={handleClick}>
            {enable.isPending ? '設定中…' : denied ? '我改好了，再試一次' : '開啟通知'}
          </Button>
          {enable.isError ? (
            <p role="alert" className="mt-3 text-center text-[13px] leading-relaxed text-danger-ink">
              開啟通知失敗，請檢查網路後再試一次。
            </p>
          ) : denied ? (
            <p role="alert" className="mt-3 text-center text-[13px] leading-relaxed text-warn-ink">
              通知目前是關閉的，請照下方說明打開。
            </p>
          ) : (
            <p className="mt-3 text-center text-[13px] leading-relaxed text-muted">
              按下後 iPhone 會詢問，請選「允許」。
            </p>
          )}
        </>
      )}

      <Notice tone="surface" title="之前按過「不允許」？" className="mt-auto">
        到 iPhone 的「設定」→「通知」→「家裡點餐」，打開「允許通知」，再回來這裡。
      </Notice>
    </main>
  )
}
