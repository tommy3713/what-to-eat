import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { ORDERS_KEY } from './use-orders'

let channelSeq = 0

/**
 * 訂閱點餐單與點餐的變動（Realtime），有變動就重新讀取點餐相關查詢。
 * 回傳是否已連上，供「即時更新中」顯示。
 */
export function useOrderRealtime(): boolean {
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    channelSeq += 1
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ORDERS_KEY })
    const channel = supabase
      .channel(`orders-${channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_sessions' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items' }, refresh)
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED')
        // 斷線重連後補讀一次，避免漏掉期間的變動
        if (status === 'SUBSCRIBED') refresh()
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [queryClient])

  return connected
}
