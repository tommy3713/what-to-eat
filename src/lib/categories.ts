// 七種固定菜色分類（SPEC D17）。唯一定義處；資料庫 recipes.category 的 check 與此對應。
// 不做分類管理介面。

export const RECIPE_CATEGORIES = ['肉類', '海鮮', '蔬菜', '蛋豆', '飯麵', '湯品', '其他'] as const

export type RecipeCategory = (typeof RECIPE_CATEGORIES)[number]

export const DEFAULT_RECIPE_CATEGORY: RecipeCategory = '其他'

export function isRecipeCategory(value: string): value is RecipeCategory {
  return (RECIPE_CATEGORIES as readonly string[]).includes(value)
}

export type CategoryGroup<T> = { category: RecipeCategory; items: T[] }

/** 依固定順序分組，空分類不出現；不認得的分類歸到「其他」。組內保持原順序。 */
export function groupByCategory<T extends { category: string }>(items: readonly T[]): CategoryGroup<T>[] {
  return RECIPE_CATEGORIES.map((category) => ({
    category,
    items: items.filter((item) => (isRecipeCategory(item.category) ? item.category : '其他') === category),
  })).filter((group) => group.items.length > 0)
}

/** 各分類的數量（分類膠囊上的已選徽章） */
export function countByCategory<T extends { category: string }>(
  items: readonly T[],
): Partial<Record<RecipeCategory, number>> {
  const counts: Partial<Record<RecipeCategory, number>> = {}
  for (const item of items) {
    const category = isRecipeCategory(item.category) ? item.category : '其他'
    counts[category] = (counts[category] ?? 0) + 1
  }
  return counts
}
