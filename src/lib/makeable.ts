import { expiryStatus } from './expiry'

// 「現在可做」判定（SPEC §5.4）與優先消耗標記（§5.5）。today 為 Asia/Taipei 本地日期。

export type StockBatch = { ingredient_id: string; quantity: number; expires_on: string }

export type IngredientInfo = { id: string; name: string; unit: string; is_seasoning: boolean }

/** 食譜的一個食材：非調味料 quantity 為所需數量，調味料為 null */
export type RecipeLine = { ingredient: IngredientInfo; quantity: number | null }

export type RecipeForCheck = { lines: readonly RecipeLine[] }

export type MissingItem =
  | { ingredient: IngredientInfo; isSeasoning: false; need: number; have: number; short: number }
  | { ingredient: IngredientInfo; isSeasoning: true }

/** 避免 0.7 + 0.1 = 0.7999… 這類浮點誤差影響判定 */
function round(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

/** 有效批次：未過期且數量 > 0（§5.3） */
export function isValidBatch(batch: StockBatch, today: string): boolean {
  return batch.quantity > 0 && expiryStatus(batch.expires_on, today) !== 'expired'
}

/** 每個食材的有效庫存總和 */
export function validStockByIngredient(inventory: readonly StockBatch[], today: string): Map<string, number> {
  const totals = new Map<string, number>()
  for (const batch of inventory) {
    if (!isValidBatch(batch, today)) continue
    totals.set(batch.ingredient_id, round((totals.get(batch.ingredient_id) ?? 0) + batch.quantity))
  }
  return totals
}

/** 缺少的食材；空陣列＝可做 */
export function missingFor(recipe: RecipeForCheck, inventory: readonly StockBatch[], today: string): MissingItem[] {
  const stock = validStockByIngredient(inventory, today)
  const missing: MissingItem[] = []
  for (const { ingredient, quantity } of recipe.lines) {
    const have = stock.get(ingredient.id) ?? 0
    if (ingredient.is_seasoning) {
      // 調味料只看有沒有，不比數量
      if (have <= 0) missing.push({ ingredient, isSeasoning: true })
      continue
    }
    const need = quantity ?? 0
    if (have < need) missing.push({ ingredient, isSeasoning: false, need, have, short: round(need - have) })
  }
  return missing
}

export function isMakeable(recipe: RecipeForCheck, inventory: readonly StockBatch[], today: string): boolean {
  return missingFor(recipe, inventory, today).length === 0
}

/** 使用了「有效且即將到期（≤3 天）」的非調味料食材 */
export function usesExpiring(recipe: RecipeForCheck, inventory: readonly StockBatch[], today: string): boolean {
  const ids = new Set(recipe.lines.filter((line) => !line.ingredient.is_seasoning).map((line) => line.ingredient.id))
  return inventory.some(
    (batch) => ids.has(batch.ingredient_id) && isValidBatch(batch, today) && expiryStatus(batch.expires_on, today) === 'soon',
  )
}

export type MenuOrderItem = { name: string; short: boolean; usesExpiring: boolean }

/** 菜單順序（§5.6）：食材足夠在前、不足在後；各組內建議優先吃在前；再依名稱。不改動原陣列。 */
export function sortForMenu<T extends MenuOrderItem>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      Number(a.short) - Number(b.short) ||
      Number(b.usesExpiring) - Number(a.usesExpiring) ||
      a.name.localeCompare(b.name, 'zh-Hant'),
  )
}
