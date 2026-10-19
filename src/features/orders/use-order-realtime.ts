import { useRealtimeRefresh } from '../realtime/use-realtime-refresh'
import { ORDERS_KEY } from './use-orders'

const TABLES = ['order_sessions', 'order_items', 'order_skips'] as const

/** 點餐單與點餐的即時更新；回傳是否已連上 */
export function useOrderRealtime(): boolean {
  return useRealtimeRefresh(TABLES, ORDERS_KEY)
}
