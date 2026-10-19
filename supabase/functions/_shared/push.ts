import * as webpush from 'jsr:@negrel/webpush@0.5.0'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

export type PushPayload = {
  title: string
  body: string
  url: string
  tag: string
}

export type PushTarget = {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

export type PushResult = { sent: number; failed: number }

/** 推播在推播服務端最多保留多久（秒）；手機離線超過這段時間就不送了 */
const PUSH_TTL_SECONDS = 12 * 60 * 60

function base64UrlToBytes(value: string): Uint8Array {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function requireEnv(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`missing secret ${name}`)
  return value
}

/**
 * VAPID 金鑰以 web-push 慣用的 base64url 格式存放：
 * 公鑰＝65 bytes 未壓縮點（0x04‖x‖y），私鑰＝32 bytes 的 d。這裡轉成 JWK 給 webpush 匯入。
 */
async function loadVapidKeys(): Promise<CryptoKeyPair> {
  const publicKey = base64UrlToBytes(requireEnv('VAPID_PUBLIC_KEY'))
  if (publicKey.length !== 65 || publicKey[0] !== 0x04) throw new Error('VAPID_PUBLIC_KEY 格式不正確')

  const x = bytesToBase64Url(publicKey.slice(1, 33))
  const y = bytesToBase64Url(publicKey.slice(33, 65))
  const d = requireEnv('VAPID_PRIVATE_KEY')

  return await webpush.importVapidKeys({
    publicKey: { kty: 'EC', crv: 'P-256', x, y },
    privateKey: { kty: 'EC', crv: 'P-256', x, y, d },
  })
}

/**
 * 對每個訂閱發送推播：成功者更新 last_success_at；回應 404／410 的訂閱刪除。
 */
export async function sendPush(
  admin: SupabaseClient,
  targets: PushTarget[],
  payload: PushPayload,
): Promise<PushResult> {
  if (targets.length === 0) return { sent: 0, failed: 0 }

  const server = await webpush.ApplicationServer.new({
    contactInformation: requireEnv('VAPID_SUBJECT'),
    vapidKeys: await loadVapidKeys(),
  })
  const message = JSON.stringify(payload)

  const results = await Promise.allSettled(
    targets.map((target) =>
      server
        .subscribe({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } })
        .pushTextMessage(message, { urgency: webpush.Urgency.High, ttl: PUSH_TTL_SECONDS }),
    ),
  )

  const succeededIds: string[] = []
  const goneIds: string[] = []
  results.forEach((result, i) => {
    const target = targets[i]
    if (result.status === 'fulfilled') {
      succeededIds.push(target.id)
      return
    }
    const reason: unknown = result.reason
    if (reason instanceof webpush.PushMessageError && [404, 410].includes(reason.response.status)) {
      goneIds.push(target.id)
    } else {
      console.error('push failed', target.id, String(reason))
    }
  })

  if (succeededIds.length > 0) {
    const { error } = await admin
      .from('push_subscriptions')
      .update({ last_success_at: new Date().toISOString() })
      .in('id', succeededIds)
    if (error) console.error('update last_success_at failed', error.message)
  }
  if (goneIds.length > 0) {
    const { error } = await admin.from('push_subscriptions').delete().in('id', goneIds)
    if (error) console.error('delete gone subscriptions failed', error.message)
  }

  return { sent: succeededIds.length, failed: targets.length - succeededIds.length }
}

/** 讀取廚師的推播訂閱（只有 notify-chef 推給廚師，SPEC D20） */
export async function loadChefTargets(admin: SupabaseClient): Promise<PushTarget[]> {
  const { data, error } = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth, profiles!inner(role)')
    .eq('profiles.role', 'chef')
  if (error) throw new Error(`load subscriptions failed: ${error.message}`)
  return (data ?? []).map(({ id, endpoint, p256dh, auth }) => ({ id, endpoint, p256dh, auth }))
}

/** 讀取所有用餐者（可限定某一人）的推播訂閱 */
export async function loadDinerTargets(admin: SupabaseClient, userId?: string): Promise<PushTarget[]> {
  let query = admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth, profiles!inner(role)')
    .eq('profiles.role', 'diner')
  if (userId) query = query.eq('user_id', userId)

  const { data, error } = await query
  if (error) throw new Error(`load subscriptions failed: ${error.message}`)
  return (data ?? []).map(({ id, endpoint, p256dh, auth }) => ({ id, endpoint, p256dh, auth }))
}
