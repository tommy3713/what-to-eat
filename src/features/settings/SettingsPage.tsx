import { Button } from '../../components/ui/Button'
import { useSignOut } from '../auth/use-auth-actions'
import { ChefPushSection } from './ChefPushSection'
import { PushTestSection } from './PushTestSection'

/** /chef/settings：我的通知（D20）、推播測試、登出 */
export function SettingsPage() {
  const signOut = useSignOut()

  return (
    <>
      <header className="px-5 pt-7">
        <h1 className="text-[26px] font-bold">設定</h1>
      </header>

      <ChefPushSection />
      <PushTestSection />

      <div className="mx-5 mt-5 flex flex-col gap-2">
        <Button variant="soft" loading={signOut.isPending} onClick={() => signOut.mutate()}>
          登出
        </Button>
        {signOut.isError && (
          <p role="alert" className="text-[13px] text-danger-ink">
            登出失敗，請再試一次。
          </p>
        )}
      </div>
    </>
  )
}
