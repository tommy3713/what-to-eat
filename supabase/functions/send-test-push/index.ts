// 發送固定測試推播給指定用餐者（未指定則全部）。SPEC §6.2
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createAdminClient, requireChef } from '../_shared/auth.ts'
import { corsHeaders, json } from '../_shared/http.ts'
import { loadDinerTargets, sendPush } from '../_shared/push.ts'
import type { PushPayload } from '../_shared/push.ts'

const TEST_PAYLOAD: PushPayload = {
  title: '測試通知',
  body: '收到這則，代表通知設定成功了',
  url: '/',
  tag: 'test-push',
}

async function readUserId(req: Request): Promise<string | undefined | null> {
  const text = await req.text()
  if (!text) return undefined
  try {
    const body: unknown = JSON.parse(text)
    if (typeof body !== 'object' || body === null || !('user_id' in body) || body.user_id == null) {
      return undefined
    }
    return typeof body.user_id === 'string' ? body.user_id : null
  } catch {
    return null
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  try {
    const admin = createAdminClient()
    const chefId = await requireChef(req, admin)
    if (chefId instanceof Response) return chefId

    const userId = await readUserId(req)
    if (userId === null) return json({ error: 'user_id must be a string' }, 400)

    const targets = await loadDinerTargets(admin, userId)
    return json(await sendPush(admin, targets, TEST_PAYLOAD))
  } catch (error) {
    console.error('send-test-push failed', error instanceof Error ? error.message : String(error))
    return json({ error: 'internal error' }, 500)
  }
})
