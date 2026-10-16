import { useMemo } from 'react'
import { useInventory } from '../inventory/use-inventory'
import { useToday } from '../inventory/use-today'
import type { RecipeWithStatus } from './recipe-status'
import { withStatus } from './recipe-status'
import { useRecipes } from './use-recipes'

/** 所有食譜（含停用）＋目前庫存下的可做狀態；開單、訂單頁、待買清單共用 */
export function useRecipeStatuses() {
  const today = useToday()
  const recipes = useRecipes()
  const inventory = useInventory()

  const all = useMemo(
    () => (recipes.data ?? []).map((r) => withStatus(r, inventory.data ?? [], today)),
    [recipes.data, inventory.data, today],
  )
  const byId = useMemo(() => new Map<string, RecipeWithStatus>(all.map((r) => [r.id, r])), [all])

  return {
    all,
    byId,
    inventory: inventory.data ?? [],
    today,
    isPending: recipes.isPending || inventory.isPending,
    isError: recipes.isError || inventory.isError,
    refetch: () => {
      void recipes.refetch()
      void inventory.refetch()
    },
  }
}
