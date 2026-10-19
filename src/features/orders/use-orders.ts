import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MenuEntry, OrderMode } from '../../lib/order-session'
import { parseMenuSnapshot } from '../../lib/order-session'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../types/database'

export type OrderSession = Omit<Tables<'order_sessions'>, 'menu_snapshot' | 'mode'> & {
  mode: OrderMode
  menu: MenuEntry[]
}

export type OrderItem = Tables<'order_items'>
export type OrderSkip = Tables<'order_skips'>

/** 所有點餐相關查詢的前綴；Realtime 收到變動時整組重新讀取 */
export const ORDERS_KEY = ['orders'] as const
const LATEST_KEY = [...ORDERS_KEY, 'latest'] as const
const itemsKey = (sessionId: string | undefined) => [...ORDERS_KEY, 'items', sessionId] as const
const skipsKey = (sessionId: string | undefined) => [...ORDERS_KEY, 'skips', sessionId] as const
const cookedKey = (sessionId: string | undefined) => [...ORDERS_KEY, 'cooked', sessionId] as const

/** 最近一張點餐單（進行中，或剛結束的那張）；沒有任何單、或最近一張被取消（D19）時為 null */
export function useLatestSession() {
  return useQuery({
    queryKey: LATEST_KEY,
    queryFn: async (): Promise<OrderSession | null> => {
      const { data, error } = await supabase
        .from('order_sessions')
        .select('*')
        .order('opened_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      // 取消的單兩端都當作還沒開單；它仍是最近一張，上一張單不會重新出現
      if (!data || data.cancelled_at) return null
      const { menu_snapshot, mode, ...row } = data
      return { ...row, mode: mode === 'fixed' ? 'fixed' : 'pick', menu: parseMenuSnapshot(menu_snapshot) }
    },
  })
}

/** 這張單的點餐（用餐者只讀得到進行中單的全部，以及自己點過的） */
export function useSessionItems(sessionId: string | undefined) {
  return useQuery({
    queryKey: itemsKey(sessionId),
    enabled: Boolean(sessionId),
    queryFn: async (): Promise<OrderItem[]> => {
      const { data, error } = await supabase
        .from('order_items')
        .select('*')
        .eq('session_id', sessionId ?? '')
        .order('created_at')
      if (error) throw error
      return data
    },
  })
}

/** 這張單選了「不點」的人（D20；廚師讀得到全部，用餐者只讀得到自己的） */
export function useSessionSkips(sessionId: string | undefined) {
  return useQuery({
    queryKey: skipsKey(sessionId),
    enabled: Boolean(sessionId),
    queryFn: async (): Promise<OrderSkip[]> => {
      const { data, error } = await supabase
        .from('order_skips')
        .select('*')
        .eq('session_id', sessionId ?? '')
      if (error) throw error
      return data
    },
  })
}

/** 這張單已經「做好了」的菜（廚師端） */
export function useCookedRecipeIds(sessionId: string | undefined) {
  return useQuery({
    queryKey: cookedKey(sessionId),
    enabled: Boolean(sessionId),
    queryFn: async (): Promise<Set<string>> => {
      const { data, error } = await supabase
        .from('cook_logs')
        .select('recipe_id')
        .eq('session_id', sessionId ?? '')
      if (error) throw error
      return new Set(data.map((log) => log.recipe_id))
    },
  })
}

/** 所有人的 id → 名字；以及用餐者名單（依加入先後，家人回覆卡片的順序）與人數 */
export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, role')
        .order('created_at')
      if (error) throw error
      const dinerIds = data.filter((p) => p.role === 'diner').map((p) => p.id)
      return {
        names: new Map(data.map((p) => [p.id, p.display_name])),
        dinerIds,
        dinerCount: dinerIds.length,
      }
    },
  })
}

export type OpenOrderResult = { session_id: string; sent: number; failed: number }

function isOpenOrderResult(value: unknown): value is OpenOrderResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'session_id' in value &&
    typeof value.session_id === 'string' &&
    'sent' in value &&
    typeof value.sent === 'number' &&
    'failed' in value &&
    typeof value.failed === 'number'
  )
}

export function openOrderErrorMessage(error: unknown): string {
  if (error instanceof FunctionsFetchError) return '連不上伺服器，請檢查網路後再試一次。'
  if (error instanceof FunctionsHttpError) {
    const status = error.context instanceof Response ? error.context.status : 0
    if (status === 401) return '登入已過期，請登出後重新登入。'
    if (status === 403) return '只有廚師可以開單。'
    if (status === 404) return '開單功能還沒部署（supabase functions deploy open-order）。'
  }
  return '開單失敗，請再試一次。'
}

/** 呼叫 Edge Function open-order：關閉舊單 → 建立新單 → 推播給用餐者 */
export function useOpenOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { mode: OrderMode; menu: MenuEntry[] }): Promise<OpenOrderResult> => {
      const { data, error } = await supabase.functions.invoke<unknown>('open-order', { body: input })
      if (error) throw error
      if (!isOpenOrderResult(data)) throw new Error('open-order 回傳格式不正確')
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
  })
}

/** 確認今日菜單：寫入 final_menu 並結束點餐（資料庫函式 confirm_menu） */
export function useConfirmMenu() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ sessionId, recipeIds }: { sessionId: string; recipeIds: string[] }) => {
      const { error } = await supabase.rpc('confirm_menu', { p_session: sessionId, p_recipe_ids: recipeIds })
      if (error) throw error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
  })
}

export function cancelOrderErrorMessage(error: unknown): string {
  if (error instanceof FunctionsFetchError) return '連不上伺服器，請檢查網路後再試一次。'
  if (error instanceof FunctionsHttpError) {
    const status = error.context instanceof Response ? error.context.status : 0
    if (status === 401) return '登入已過期，請登出後重新登入。'
    if (status === 403) return '只有廚師可以取消。'
    if (status === 404) return '找不到這張單，可能已經被取消了。'
    if (status === 409) return '這張單已經有菜做好了，不能取消。'
  }
  return '取消失敗，請再試一次。'
}

/** 取消整張單（Edge Function cancel-order）：記下取消時間 → 推播給用餐者（SPEC D19） */
export function useCancelOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase.functions.invoke('cancel-order', { body: { session_id: sessionId } })
      if (error) throw error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
  })
}

export type Deduction = { inventory_item_id: string; amount: number }

/** 做好了 → 確認扣除（資料庫函式 confirm_cook，單一交易） */
export function useConfirmCook() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { sessionId: string; recipeId: string; deductions: Deduction[] }) => {
      const { error } = await supabase.rpc('confirm_cook', {
        p_session: input.sessionId,
        p_recipe: input.recipeId,
        p_deductions: input.deductions,
      })
      if (error) throw error
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['inventory'] }),
      ]),
  })
}

/**
 * 用餐者送出／更新自己的回覆（資料庫函式 submit_my_order，單一交易）：
 * 勾了菜＝點這些；空陣列＝不點（D20）。成功後通知廚師，通知失敗不影響送出、不提示。
 */
export function useSubmitMyOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { sessionId: string; recipeIds: string[] }) => {
      const { error } = await supabase.rpc('submit_my_order', {
        p_session: input.sessionId,
        p_recipe_ids: input.recipeIds,
      })
      if (error) throw error
    },
    onSuccess: (_data, input) => {
      void supabase.functions.invoke('notify-chef', { body: { session_id: input.sessionId } })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDERS_KEY }),
  })
}
