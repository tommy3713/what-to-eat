// 開單：關閉舊單 → 建立新單（寫入 mode 與菜單快照）→ 推播給所有用餐者裝置。SPEC §6.1
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createAdminClient, requireChef } from '../_shared/auth.ts'
import { corsHeaders, json } from '../_shared/http.ts'
import { loadDinerTargets, sendPush } from '../_shared/push.ts'
import type { PushPayload } from '../_shared/push.ts'

type Mode = 'pick' | 'fixed'

type MenuEntry = {
  recipe_id: string
  name: string
  description: string | null
  category: string
  short: boolean
  uses_expiring: boolean
  chef_pick: boolean
}

const PAYLOADS: Record<Mode, PushPayload> = {
  pick: { title: '這餐想吃什麼？', body: '點開看看今天的菜單', url: '/order', tag: 'open-order' },
  fixed: { title: '今天吃什麼', body: '廚師決定好了，也可以加點', url: '/order', tag: 'open-order' },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function parseEntry(value: unknown): MenuEntry | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  if (typeof v.recipe_id !== 'string' || !UUID.test(v.recipe_id)) return null
  if (typeof v.name !== 'string' || v.name.trim() === '') return null
  if (v.description !== null && v.description !== undefined && typeof v.description !== 'string') return null
  if (typeof v.category !== 'string') return null
  if (typeof v.short !== 'boolean' || typeof v.uses_expiring !== 'boolean' || typeof v.chef_pick !== 'boolean') {
    return null
  }
  return {
    recipe_id: v.recipe_id.toLowerCase(),
    name: v.name,
    description: typeof v.description === 'string' ? v.description : null,
    category: v.category,
    short: v.short,
    uses_expiring: v.uses_expiring,
    chef_pick: v.chef_pick,
  }
}

/** 驗證輸入；不合法回傳錯誤訊息 */
function parseBody(body: unknown): { mode: Mode; menu: MenuEntry[] } | string {
  if (typeof body !== 'object' || body === null) return 'body must be an object'
  const b = body as Record<string, unknown>
  if (b.mode !== 'pick' && b.mode !== 'fixed') return "mode must be 'pick' or 'fixed'"
  if (!Array.isArray(b.menu) || b.menu.length === 0) return 'menu must be a non-empty array'

  const menu: MenuEntry[] = []
  for (const item of b.menu) {
    const entry = parseEntry(item)
    if (!entry) return 'invalid menu entry'
    menu.push(entry)
  }
  if (new Set(menu.map((m) => m.recipe_id)).size !== menu.length) return 'duplicate recipe_id in menu'

  const picks = menu.filter((m) => m.chef_pick).length
  if (b.mode === 'fixed' && picks === 0) return 'fixed mode needs at least one chef_pick'
  if (b.mode === 'pick' && picks > 0) return 'pick mode must not have chef_pick'
  return { mode: b.mode, menu }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  try {
    const admin = createAdminClient()
    const chefId = await requireChef(req, admin)
    if (chefId instanceof Response) return chefId

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return json({ error: 'invalid json' }, 400)
    }
    const input = parseBody(body)
    if (typeof input === 'string') return json({ error: input }, 400)

    // 關閉舊單與建立新單在同一個交易內（資料庫函式 open_order）
    const { data: sessionId, error } = await admin.rpc('open_order', {
      p_opened_by: chefId,
      p_mode: input.mode,
      p_menu: input.menu,
    })
    if (error || typeof sessionId !== 'string') {
      console.error('open_order failed', error?.message)
      return json({ error: 'open order failed' }, 500)
    }

    // 單已建立；推播失敗不影響開單結果，只反映在 sent／failed
    let result = { sent: 0, failed: 0 }
    try {
      result = await sendPush(admin, await loadDinerTargets(admin), PAYLOADS[input.mode])
    } catch (pushError) {
      console.error('push failed', pushError instanceof Error ? pushError.message : String(pushError))
    }
    return json({ session_id: sessionId, ...result })
  } catch (error) {
    console.error('open-order failed', error instanceof Error ? error.message : String(error))
    return json({ error: 'internal error' }, 500)
  }
})
