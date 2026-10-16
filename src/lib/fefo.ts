import { expiryStatus } from './expiry'

// 「做好了」扣除量預填：先到期先扣（SPEC §5.9）。today 為 Asia/Taipei 本地日期。

export type FefoBatch = { id: string; quantity: number; expires_on: string }

export type FefoAllocation = { batchId: string; amount: number }

export type FefoResult = {
  /** 依到期日由早到晚，只含有扣到的批次 */
  allocations: FefoAllocation[]
  /** 預填總量 */
  total: number
  /** 庫存不足的差額；夠的話為 0 */
  short: number
}

function round(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

/**
 * 從最早到期的有效批次（未過期、數量 > 0）開始扣，跨批次累計到滿足 need。
 * 庫存不足時，預填為全部有效庫存，並回傳差額。
 */
export function fefoPrefill(need: number, batches: readonly FefoBatch[], today: string): FefoResult {
  const valid = batches
    .filter((b) => b.quantity > 0 && expiryStatus(b.expires_on, today) !== 'expired')
    .sort((a, b) => a.expires_on.localeCompare(b.expires_on) || a.id.localeCompare(b.id))

  const allocations: FefoAllocation[] = []
  let remaining = round(Math.max(need, 0))
  for (const batch of valid) {
    if (remaining <= 0) break
    const amount = Math.min(batch.quantity, remaining)
    allocations.push({ batchId: batch.id, amount })
    remaining = round(remaining - amount)
  }

  const total = round(allocations.reduce((sum, a) => sum + a.amount, 0))
  return { allocations, total, short: remaining }
}
