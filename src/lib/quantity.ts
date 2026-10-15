// 數量輸入與顯示

/** 數量步進器每次增減的量：g、ml 這類小單位一次 50，其餘一次 1 */
export function quantityStep(unit: string): number {
  return unit === 'g' || unit === 'ml' ? 50 : 1
}

/** 解析使用者輸入的數量；必須是大於 0 的數字，否則回傳 null */
export function parseQuantity(input: string): number | null {
  const trimmed = input.trim()
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null
  const value = Number(trimmed)
  return value > 0 ? value : null
}

/** 步進：減到 0 以下時停在 0（由送出時的驗證擋下 0） */
export function stepQuantity(input: string, step: number, direction: 1 | -1): string {
  const current = Number(input.trim())
  const base = Number.isFinite(current) && input.trim() !== '' ? current : 0
  const next = Math.max(0, base + step * direction)
  // 避免 0.1 + 0.2 這類浮點誤差
  return String(Math.round(next * 1000) / 1000)
}

/** 顯示用：去掉多餘的小數位 */
export function formatQuantity(value: number): string {
  return String(Math.round(value * 1000) / 1000)
}
