import { useState } from 'react'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { Button } from '../../components/ui/Button'
import { cancelOrderErrorMessage, useCancelOrder } from './use-orders'

/** 確認後、還沒做任何一道時的「取消這張單」，先開面板防手滑（SPEC D19、§5.8） */
export function CancelOrderButton({ sessionId }: { sessionId: string }) {
  const [asking, setAsking] = useState(false)
  const cancel = useCancelOrder()

  function close() {
    if (cancel.isPending) return
    setAsking(false)
    cancel.reset()
  }

  return (
    <>
      <div className="mx-5 mt-6">
        <Button variant="soft-danger" onClick={() => setAsking(true)}>
          取消這張單
        </Button>
      </div>
      {asking && (
        <BottomSheet
          title="取消這張單？"
          subtitle="家人會收到通知，點的菜會一起清掉，之後要重新請家人點餐。"
          onClose={close}
        >
          {cancel.isError && (
            <p role="alert" className="text-[13px] text-danger-ink">
              {cancelOrderErrorMessage(cancel.error)}
            </p>
          )}
          <div className="mt-1 flex gap-2.5">
            <Button variant="outline" className="flex-1" disabled={cancel.isPending} onClick={close}>
              先不要
            </Button>
            <Button
              variant="danger"
              className="flex-[2]"
              loading={cancel.isPending}
              onClick={() => cancel.mutate(sessionId)}
            >
              {cancel.isPending ? '取消中…' : '取消這張單'}
            </Button>
          </div>
        </BottomSheet>
      )}
    </>
  )
}
