// 食材分類（SPEC §3 ingredients.category）。與菜色分類 categories.ts 是兩回事。

export const INGREDIENT_CATEGORIES = ['肉類', '海鮮', '蛋奶', '蔬菜', '主食', '調味料', '其他'] as const

export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number]

/** 依分類固定順序、再依名稱排序（入庫頁的品項清單） */
export function sortIngredients<T extends { category: string; name: string }>(items: readonly T[]): T[] {
  const rank = (category: string) => {
    const index = (INGREDIENT_CATEGORIES as readonly string[]).indexOf(category)
    return index === -1 ? INGREDIENT_CATEGORIES.length : index
  }
  return [...items].sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name, 'zh-Hant'))
}
