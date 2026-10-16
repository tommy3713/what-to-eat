import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

let channelSeq = 0

/**
 * 訂閱資料表變動（Realtime），有變動就重新讀取指定前綴的查詢。
 * 回傳是否已連上，供「即時更新中」顯示。
 */
export function useRealtimeRefresh(tables: readonly string[], queryKey: readonly string[]): boolean {
  const queryClient = useQueryClient()
  const [connected, setConnected] = useState(false)
  const tablesKey = tables.join(',')
  const prefix = queryKey.join('/')

  useEffect(() => {
    channelSeq += 1
    const refresh = () => void queryClient.invalidateQueries({ queryKey: prefix.split('/') })
    let channel = supabase.channel(`realtime-${channelSeq}`)
    for (const table of tablesKey.split(',')) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, refresh)
    }
    channel.subscribe((status) => {
      setConnected(status === 'SUBSCRIBED')
      // 斷線重連後補讀一次，避免漏掉期間的變動
      if (status === 'SUBSCRIBED') refresh()
    })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [queryClient, tablesKey, prefix])

  return connected
}
