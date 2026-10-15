/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Parameters<typeof precacheAndRoute>[0]
}

// 只預先快取建置產生的靜態資源；API 請求一律走網路，不快取。
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

self.addEventListener('install', () => {
  void self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

type PushPayload = {
  title: string
  body: string
  url: string
  tag?: string
}

const FALLBACK_PAYLOAD: PushPayload = {
  title: '家裡點餐',
  body: '有新消息，點開看看',
  url: '/',
}

function readPayload(data: PushMessageData | null): PushPayload {
  if (!data) return FALLBACK_PAYLOAD
  try {
    const parsed: unknown = data.json()
    if (typeof parsed !== 'object' || parsed === null) return FALLBACK_PAYLOAD
    const p = parsed as Record<string, unknown>
    return {
      title: typeof p.title === 'string' && p.title ? p.title : FALLBACK_PAYLOAD.title,
      body: typeof p.body === 'string' ? p.body : FALLBACK_PAYLOAD.body,
      url: typeof p.url === 'string' && p.url.startsWith('/') ? p.url : FALLBACK_PAYLOAD.url,
      tag: typeof p.tag === 'string' ? p.tag : undefined,
    }
  } catch {
    return FALLBACK_PAYLOAD
  }
}

// iOS 規定：收到推播就一定要顯示通知，否則會撤銷權限。
// readPayload 不會丟例外，所有路徑都會走到 showNotification。
self.addEventListener('push', (event) => {
  const payload = readPayload(event.data)
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      data: { url: payload.url },
    }),
  )
})

// 聚焦既有視窗；沒有開著的視窗才開啟 payload 的 url
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data: unknown = event.notification.data
  const url =
    typeof data === 'object' && data !== null && 'url' in data && typeof data.url === 'string'
      ? data.url
      : '/'

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = windows[0]
      if (existing) {
        await existing.focus()
        return
      }
      await self.clients.openWindow(url)
    })(),
  )
})
