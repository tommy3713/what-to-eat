// 評分（SPEC §5.12）：0 到 5 分，以 0.5 為單位；null＝未評分（與 0 分不同）

export const RATING_MAX = 5
export const RATING_STEP = 0.5

export type StarFill = 'full' | 'half' | 'empty'

export function isValidScore(value: number): boolean {
  return value >= 0 && value <= RATING_MAX && Number.isInteger(value * 2)
}

/**
 * −／＋ 每次 0.5 分，夾在 0 到 5。
 * 未評分時按 ＋ 從 0.5 開始；按 − 維持未評分。
 */
export function stepScore(score: number | null, direction: 1 | -1): number | null {
  if (score === null) return direction === 1 ? RATING_STEP : null
  const next = score + RATING_STEP * direction
  return Math.min(RATING_MAX, Math.max(0, next))
}

/** 點第 index 顆星（0 起算）：點左半邊是半顆 */
export function scoreFromStar(index: number, leftHalf: boolean): number {
  return index + (leftHalf ? 0.5 : 1)
}

/** 第 index 顆星（0 起算）要畫成滿、半或空 */
export function starFill(score: number | null, index: number): StarFill {
  if (score === null || score <= index) return 'empty'
  return score >= index + 1 ? 'full' : 'half'
}

/** 分數顯示：一律一位小數，例：4.0、4.5 */
export function formatScore(score: number): string {
  return score.toFixed(1)
}
