import { Bell } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { PushResult } from './use-send-test-push'
import { testPushErrorMessage, useSendTestPush } from './use-send-test-push'

function ErrorNotice({ error }: { error: unknown }) {
  const { title, detail } = testPushErrorMessage(error)
  return (
    <Notice tone="danger" title={title}>
      {detail}
    </Notice>
  )
}

function ResultNotice({ result }: { result: PushResult }) {
  if (result.sent === 0 && result.failed === 0) {
    return <Notice tone="warn" title="目前沒有用餐者開啟通知" />
  }
  if (result.failed === 0) {
    return <Notice tone="ok" title={`已送出到 ${result.sent} 支裝置`} />
  }
  return (
    <Notice tone="warn" title={`已送出 ${result.sent} 支，${result.failed} 支失敗`}>
      已失效的裝置會自動移除，請對方重新打開 App。
    </Notice>
  )
}

export function PushTestSection() {
  const sendTest = useSendTestPush()

  return (
    <section className="mx-5 mt-5 flex flex-col gap-2">
      <h2 className="text-base font-bold">推播測試</h2>
      <Button
        variant="outline"
        loading={sendTest.isPending}
        icon={<Bell aria-hidden="true" size={20} strokeWidth={1.8} />}
        onClick={() => sendTest.mutate(undefined)}
      >
        {sendTest.isPending ? '發送中…' : '發送測試推播給所有用餐者'}
      </Button>
      <span className="text-[13px] text-muted">測試通知不會開啟點餐單。</span>
      {sendTest.isSuccess && <ResultNotice result={sendTest.data} />}
      {sendTest.isError && <ErrorNotice error={sendTest.error} />}
    </section>
  )
}
