import type { IngredientInfo, RecipeLine, StockBatch } from './makeable'
import { validStockByIngredient } from './makeable'
import { formatQuantity } from './quantity'

// 待買清單（SPEC §5.10）。today 為 Asia/Taipei 本地日期。

export type ShoppingRecipe = { id: string; name: string; lines: readonly RecipeLine[] }

export type ShoppingItem =
  | {
      ingredient: IngredientInfo
      isSeasoning: false
      need: number
      have: number
      buy: number
      /** 用在哪些菜與各需多少 */
      usedIn: { recipeName: string; quantity: number }[]
    }
  | { ingredient: IngredientInfo; isSeasoning: true; usedIn: { recipeName: string }[] }

function round(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

/**
 * 依待做的菜算出還缺什麼：
 * - 非調味料：各道菜所需數量依食材加總（每道菜一張單只煮一次，不乘人數），扣掉全部有效庫存，差額 > 0 才列入
 * - 調味料：沒有任何有效批次才列入，不帶數量
 * 非調味料在前、調味料在後，各自依名稱排序。
 */
export function shoppingList(
  recipes: readonly ShoppingRecipe[],
  inventory: readonly StockBatch[],
  today: string,
): ShoppingItem[] {
  const stock = validStockByIngredient(inventory, today)
  const needs = new Map<string, { ingredient: IngredientInfo; need: number; usedIn: { recipeName: string; quantity: number }[] }>()
  const seasonings = new Map<string, { ingredient: IngredientInfo; usedIn: { recipeName: string }[] }>()

  for (const recipe of recipes) {
    for (const { ingredient, quantity } of recipe.lines) {
      if (ingredient.is_seasoning) {
        const entry = seasonings.get(ingredient.id) ?? { ingredient, usedIn: [] }
        entry.usedIn.push({ recipeName: recipe.name })
        seasonings.set(ingredient.id, entry)
        continue
      }
      const amount = quantity ?? 0
      const entry = needs.get(ingredient.id) ?? { ingredient, need: 0, usedIn: [] }
      entry.need = round(entry.need + amount)
      entry.usedIn.push({ recipeName: recipe.name, quantity: amount })
      needs.set(ingredient.id, entry)
    }
  }

  const byName = (a: { ingredient: IngredientInfo }, b: { ingredient: IngredientInfo }) =>
    a.ingredient.name.localeCompare(b.ingredient.name, 'zh-Hant')

  const quantityItems: ShoppingItem[] = [...needs.values()]
    .map(({ ingredient, need, usedIn }) => {
      const have = stock.get(ingredient.id) ?? 0
      return { ingredient, isSeasoning: false as const, need, have, buy: round(need - have), usedIn }
    })
    .filter((item) => item.buy > 0)
    .sort(byName)

  const seasoningItems: ShoppingItem[] = [...seasonings.values()]
    .filter(({ ingredient }) => (stock.get(ingredient.id) ?? 0) <= 0)
    .map(({ ingredient, usedIn }) => ({ ingredient, isSeasoning: true as const, usedIn }))
    .sort(byName)

  return [...quantityItems, ...seasoningItems]
}

/** 「複製清單」的純文字：每行「品名 數量單位」，調味料只寫品名 */
export function shoppingText(items: readonly ShoppingItem[]): string {
  return items
    .map((item) =>
      item.isSeasoning ? item.ingredient.name : `${item.ingredient.name} ${formatQuantity(item.buy)}${item.ingredient.unit}`,
    )
    .join('\n')
}
