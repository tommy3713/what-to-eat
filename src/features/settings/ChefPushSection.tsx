import { Bell } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import { getPushPermission } from '../../lib/push'
import { useCurrentProfile } from '../auth/RequireRole'
import { useEnablePush } from '../push/use-push-actions'

const CHIP = 'rounded-full px-2.5 py-[3px] text-xs font-bold'

/** 「我的通知」：家人回覆時通知廚師（SPEC D20、§7 廚師流程）；由使用者點擊才請求權限 */
export function ChefPushSection() {
  const profile = useCurrentProfile()
  const [permission, setPermission] = useState(getPushPermission)
  const enable = useEnablePush(profile.id)
  const on = permission === 'granted' && !enable.isError

  function handleClick() {
    enable.mutate(undefined, { onSettled: () => setPermission(getPushPermission()) })
  }

  return (
    <section className="mx-5 mt-[18px] flex flex-col gap-2">
      <h2 className="text-base font-bold">我的通知</h2>
      <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-bold">家人回覆時通知我</span>
          {on ? (
            <span className={`${CHIP} bg-ok-soft text-ok-ink`}>通知已開啟</span>
          ) : (
            <span className={`${CHIP} bg-warn-soft text-warn-ink`}>
              {permission === 'denied' ? '已被封鎖' : '尚未開啟'}
            </span>
          )}
        </div>
        <span className="text-[13px] leading-normal text-muted">
          家人送出點餐、加點、不加點或這餐不點時，這支手機會收到通知。
        </span>

        {permission === 'unsupported' ? (
          <Notice tone="neutral" title="要先加入主畫面才能收通知">
            iPhone 請在 Safari 按「分享」→「加入主畫面」，再從主畫面的圖示開啟，回到這裡開啟通知。
          </Notice>
        ) : permission === 'denied' ? (
          <Notice tone="warn" title="通知目前是關閉的">
            到 iPhone 的「設定」→「通知」→「家裡點餐」，打開「允許通知」，再回來這裡。
          </Notice>
        ) : (
          !on && (
            <Button
              radius={12}
              loading={enable.isPending}
              icon={<Bell aria-hidden="true" size={20} strokeWidth={1.8} />}
              onClick={handleClick}
            >
              {enable.isPending ? '設定中…' : enable.isError ? '再試一次' : '開啟通知'}
            </Button>
          )
        )}
        {enable.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            開啟通知失敗，請檢查網路後再試一次。
          </p>
        )}
      </div>
    </section>
  )
}
