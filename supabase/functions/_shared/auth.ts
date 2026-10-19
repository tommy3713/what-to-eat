import { createClient } from 'npm:@supabase/supabase-js@2'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { json } from './http.ts'

/** service_role client：只在 Edge Function 內使用，繞過 RLS */
export function createAdminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceRoleKey) throw new Error('missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  return createClient(url, serviceRoleKey, { auth: { persistSession: false } })
}

/** 驗證 JWT 並確認呼叫者 role = chef；通過回傳 userId，否則回傳錯誤 Response */
export function requireChef(req: Request, admin: SupabaseClient): Promise<string | Response> {
  return requireRole(req, admin, 'chef')
}

/** 驗證 JWT 並確認呼叫者 role = diner（notify-chef 用）；通過回傳 userId，否則回傳錯誤 Response */
export function requireDiner(req: Request, admin: SupabaseClient): Promise<string | Response> {
  return requireRole(req, admin, 'diner')
}

async function requireRole(req: Request, admin: SupabaseClient, role: 'chef' | 'diner'): Promise<string | Response> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'unauthorized' }, 401)

  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401)

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('role')
    .eq('id', userData.user.id)
    .maybeSingle()
  if (profileError) return json({ error: 'profile lookup failed' }, 500)
  if (profile?.role !== role) return json({ error: 'forbidden' }, 403)

  return userData.user.id
}
