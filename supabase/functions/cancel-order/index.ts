// 取消整張單：記下取消時間（資料庫函式 cancel_order）→ 推播告訴用餐者。SPEC D19、§6.3
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createAdminClient, requireChef } from '../_shared/auth.ts'
import { corsHeaders, json } from '../_shared/http.ts'
import { loadDinerTargets, sendPush } from '../_shared/push.ts'
import type { PushPayload } from '../_shared/push.ts'

// tag 與開單相同：取代還留在通知中心的開單通知
const PAYLOAD: PushPayload = {
  title: '這餐取消了',
  body: '廚師會重新開單，到時候再點一次',
  url: '/order',
  tag: 'open-order',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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
    const sessionId = typeof body === 'object' && body !== null ? (body as Record<string, unknown>).session_id : null
    if (typeof sessionId !== 'string' || !UUID.test(sessionId)) return json({ error: 'session_id must be a uuid' }, 400)

    const { error } = await admin.rpc('cancel_order', { p_session: sessionId })
    if (error) {
      if (error.code === 'P0002') return json({ error: 'session not found' }, 404)
      // 不是最近一張、還沒確認、已取消、已有菜做好了
      if (error.code === '55000') return json({ error: error.message }, 409)
      console.error('cancel_order failed', error.message)
      return json({ error: 'cancel order failed' }, 500)
    }

    // 單已取消；推播失敗不影響結果，只反映在 sent／failed
    let result = { sent: 0, failed: 0 }
    try {
      result = await sendPush(admin, await loadDinerTargets(admin), PAYLOAD)
    } catch (pushError) {
      console.error('push failed', pushError instanceof Error ? pushError.message : String(pushError))
    }
    return json(result)
  } catch (error) {
    console.error('cancel-order failed', error instanceof Error ? error.message : String(error))
    return json({ error: 'internal error' }, 500)
  }
})
