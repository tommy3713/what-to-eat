import type { MissingItem, StockBatch } from '../../lib/makeable'
import { missingFor, usesExpiring } from '../../lib/makeable'
import { formatQuantity } from '../../lib/quantity'
import type { Recipe } from './use-recipes'

export type RecipeWithStatus = Recipe & { missing: MissingItem[]; short: boolean; usesExpiring: boolean }

export function withStatus(recipe: Recipe, inventory: readonly StockBatch[], today: string): RecipeWithStatus {
  const missing = missingFor(recipe, inventory, today)
  return { ...recipe, missing, short: missing.length > 0, usesExpiring: usesExpiring(recipe, inventory, today) }
}

/** 「雞胸肉 300 g・老薑 3 片・醬油」 */
export function linesSummary(recipe: Recipe): string {
  return recipe.lines
    .map(({ ingredient, quantity }) =>
      ingredient.is_seasoning || quantity === null
        ? ingredient.name
        : `${ingredient.name} ${formatQuantity(quantity)} ${ingredient.unit}`,
    )
    .join('・')
}

/** 「缺：牛排、味醂」 */
export function missingLabel(missing: readonly MissingItem[]): string {
  return `缺：${missing.map((m) => m.ingredient.name).join('、')}`
}
