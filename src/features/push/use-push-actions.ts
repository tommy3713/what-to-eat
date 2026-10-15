import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { enablePush, syncPushSubscription } from '../../lib/push'

export function useEnablePush(userId: string) {
  return useMutation({ mutationFn: () => enablePush(userId) })
}

/** 每次開啟（或回到）App 時，同步推播訂閱；失敗不打擾使用者，下次開啟再試 */
export function usePushSync(userId: string) {
  const { mutate } = useMutation({ mutationFn: () => syncPushSubscription(userId) })

  useEffect(() => {
    const run = () => {
      if (document.visibilityState === 'visible') mutate()
    }
    run()
    document.addEventListener('visibilitychange', run)
    return () => document.removeEventListener('visibilitychange', run)
  }, [mutate])
}
