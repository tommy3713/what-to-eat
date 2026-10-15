import { supabase } from './supabase'

export type PushPermission = NotificationPermission | 'unsupported'

export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function getPushPermission(): PushPermission {
  return isPushSupported() ? Notification.permission : 'unsupported'
}

function base64UrlToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const raw = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

/** 訂閱用的 VAPID 公鑰是否已更換；瀏覽器沒提供（null）時視為沒換，避免每次開啟都重訂 */
function keyChanged(current: ArrayBuffer | null, expected: Uint8Array): boolean {
  if (!current) return false
  const a = new Uint8Array(current)
  return a.length !== expected.length || a.some((byte, i) => byte !== expected[i])
}

function vapidPublicKey(): Uint8Array<ArrayBuffer> {
  const key = import.meta.env.VITE_VAPID_PUBLIC_KEY
  if (!key) throw new Error('缺少 VITE_VAPID_PUBLIC_KEY')
  return base64UrlToBytes(key)
}

/** 取得有效訂閱：沒有、已過期、或 VAPID 金鑰已更換時重新訂閱 */
async function ensureSubscription(): Promise<PushSubscription> {
  const registration = await navigator.serviceWorker.ready
  const key = vapidPublicKey()
  const existing = await registration.pushManager.getSubscription()

  if (existing) {
    const expired = existing.expirationTime !== null && existing.expirationTime <= Date.now()
    if (!expired && !keyChanged(existing.options.applicationServerKey, key)) return existing
    await existing.unsubscribe()
    // 舊的 endpoint 已失效，順手從資料庫移除（RLS 只允許刪自己的）
    await supabase.from('push_subscriptions').delete().eq('endpoint', existing.endpoint)
  }

  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
}

async function saveSubscription(userId: string, subscription: PushSubscription): Promise<void> {
  const { keys } = subscription.toJSON()
  if (!keys?.p256dh || !keys.auth) throw new Error('推播訂閱缺少金鑰')

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      user_agent: navigator.userAgent,
    },
    { onConflict: 'endpoint' },
  )
  if (error) throw error
}

/**
 * 由使用者點擊觸發：請求通知權限 → 訂閱 → 存到 push_subscriptions。
 * requestPermission 必須是第一個 await，才會落在 iOS 要求的使用者手勢內。
 */
export async function enablePush(userId: string): Promise<NotificationPermission> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission

  await saveSubscription(userId, await ensureSubscription())
  return permission
}

/** 每次開啟 App：權限已授予就確認訂閱仍有效並同步到資料庫（不會跳出權限詢問） */
export async function syncPushSubscription(userId: string): Promise<void> {
  if (getPushPermission() !== 'granted') return
  await saveSubscription(userId, await ensureSubscription())
}
