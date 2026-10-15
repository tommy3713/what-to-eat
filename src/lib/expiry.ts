import { EXPIRY_WARN_DAYS } from './constants'
import { diffDays } from './date'

// 到期狀態（SPEC §5.2）。today 由呼叫端傳入 Asia/Taipei 的本地日期。

export type ExpiryStatus = 'expired' | 'soon' | 'ok'

/** 還剩幾天到期；今天到期為 0，昨天到期為 -1 */
export function daysLeft(expiresOn: string, today: string): number {
  return diffDays(expiresOn, today)
}

export function expiryStatus(expiresOn: string, today: string): ExpiryStatus {
  const days = daysLeft(expiresOn, today)
  if (days < 0) return 'expired'
  if (days <= EXPIRY_WARN_DAYS) return 'soon'
  return 'ok'
}

/** 顏色旁邊的文字，不單靠顏色傳達狀態 */
export function expiryLabel(expiresOn: string, today: string): string {
  const days = daysLeft(expiresOn, today)
  if (days < 0) return `已過期 ${-days} 天`
  if (days === 0) return '今天到期'
  return `剩 ${days} 天`
}

/** 需要廚師馬上處理：已過期或今天到期 */
export function needsAction(expiresOn: string, today: string): boolean {
  return daysLeft(expiresOn, today) <= 0
}

export type ExpiryItem = { expiresOn: string; name: string }

/**
 * 依到期狀態排序：已過期 → 即將到期 → 正常；同狀態內越早到期越前面，再依名稱。
 * 狀態由到期日單調決定，因此依到期日排序即符合狀態順序。不改動原陣列。
 */
export function sortByExpiry<T extends ExpiryItem>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => a.expiresOn.localeCompare(b.expiresOn) || a.name.localeCompare(b.name, 'zh-Hant'),
  )
}

/** 首頁「快過期，優先吃掉」：已過期與即將到期的前 limit 項 */
export function expiringSoon<T extends ExpiryItem>(items: readonly T[], today: string, limit: number): T[] {
  return sortByExpiry(items.filter((item) => expiryStatus(item.expiresOn, today) !== 'ok')).slice(0, limit)
}
