// 家人送出（或修改、不點）後，把目前的回覆摘要推播給廚師。SPEC D20、§6.4
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createAdminClient, requireDiner } from '../_shared/auth.ts'
import { corsHeaders, json } from '../_shared/http.ts'
import { loadChefTargets, sendPush } from '../_shared/push.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// tag 固定：新的一則取代通知中心裡舊的那則
const TAG = 'order-replies'

type Reply = { name: string; label: string; at: number }

// 文字規則同 src/lib/replies.ts 的 replyLabel（Edge Function 無法引用前端程式）
function labelFor(mode: string, count: number): string {
  if (mode === 'fixed') return count > 0 ? `加點 ${count} 道` : '不加點'
  return count > 0 ? `點了 ${count} 道` : '這餐不點'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  try {
    const admin = createAdminClient()
    const dinerId = await requireDiner(req, admin)
    if (dinerId instanceof Response) return dinerId

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return json({ error: 'invalid json' }, 400)
    }
    const sessionId = typeof body === 'object' && body !== null ? (body as Record<string, unknown>).session_id : null
    if (typeof sessionId !== 'string' || !UUID.test(sessionId)) return json({ error: 'session_id must be a uuid' }, 400)

    // 只替最近一張、還沒結束的單推播
    const { data: latest, error: latestError } = await admin
      .from('order_sessions')
      .select('id, mode, closed_at')
      .order('opened_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (latestError) throw new Error(`load session failed: ${latestError.message}`)
    if (!latest || latest.id !== sessionId || latest.closed_at !== null) {
      return json({ error: 'session is not open' }, 409)
    }

    const [diners, items, skips] = await Promise.all([
      admin.from('profiles').select('id, display_name').eq('role', 'diner'),
      admin.from('order_items').select('diner_id, recipe_id, created_at').eq('session_id', sessionId),
      admin.from('order_skips').select('diner_id, created_at').eq('session_id', sessionId),
    ])
    if (diners.error) throw new Error(`load diners failed: ${diners.error.message}`)
    if (items.error) throw new Error(`load items failed: ${items.error.message}`)
    if (skips.error) throw new Error(`load skips failed: ${skips.error.message}`)

    // 只列已回覆的人，依最後送出時間先後；有點的菜就算有點（理論上與不點互斥）
    const replies = (diners.data ?? []).flatMap((diner): Reply[] => {
      const mine = (items.data ?? []).filter((i) => i.diner_id === diner.id)
      if (mine.length > 0) {
        const count = new Set(mine.map((i) => i.recipe_id)).size
        const at = Math.max(...mine.map((i) => Date.parse(i.created_at)))
        return [{ name: diner.display_name, label: labelFor(latest.mode, count), at }]
      }
      const skip = (skips.data ?? []).find((s) => s.diner_id === diner.id)
      return skip ? [{ name: diner.display_name, label: labelFor(latest.mode, 0), at: Date.parse(skip.created_at) }] : []
    })
    replies.sort((a, b) => a.at - b.at)

    const result = await sendPush(admin, await loadChefTargets(admin), {
      title: `家人回覆 ${replies.length}／${(diners.data ?? []).length}`,
      body: replies.map((r) => `${r.name}${r.label}`).join('・'),
      url: '/chef/orders',
      tag: TAG,
    })
    return json(result)
  } catch (error) {
    console.error('notify-chef failed', error instanceof Error ? error.message : String(error))
    return json({ error: 'internal error' }, 500)
  }
})
