import { useMemo } from 'react'
import type { MenuEntry } from '../../lib/order-session'
import { candidateIds, dinersByRecipe, pendingRecipeIds, sortByOrderCount } from '../../lib/order-session'
import { dinerReplies } from '../../lib/replies'
import type { ShoppingRecipe } from '../../lib/shopping'
import { shoppingList } from '../../lib/shopping'
import { useRecipeStatuses } from '../recipes/use-recipe-statuses'
import { useCookedRecipeIds, useLatestSession, useProfiles, useSessionItems, useSessionSkips } from './use-orders'

/**
 * 廚師端訂單頁與首頁共用：最近一張單、點餐彙總、家人回覆、候選菜、已做的菜與待買清單。
 */
export function useOrderOverview() {
  const statuses = useRecipeStatuses()
  const latest = useLatestSession()
  const session = latest.data ?? null
  const items = useSessionItems(session?.id)
  const skips = useSessionSkips(session?.id)
  const cooked = useCookedRecipeIds(session?.id)
  const profiles = useProfiles()

  const derived = useMemo(() => {
    const menu = session?.menu ?? []
    const orderItems = items.data ?? []
    const cookedIds = cooked.data ?? new Set<string>()
    const diners = dinersByRecipe(orderItems)
    const candidates = new Set(candidateIds(menu, orderItems))
    const pending = session ? pendingRecipeIds(session.final_menu, menu, orderItems, cookedIds) : []
    const shoppingRecipes = pending.flatMap((id): ShoppingRecipe[] => {
      const recipe = statuses.byId.get(id)
      return recipe ? [recipe] : []
    })
    return {
      menu,
      diners,
      cookedIds,
      /** 候選菜，依點的人數排序（fixed 的主菜單維持菜單順序） */
      candidates: sortByOrderCount(
        menu.filter((m) => candidates.has(m.recipe_id)),
        diners,
      ),
      dinerTotal: new Set(orderItems.map((i) => i.diner_id)).size,
      portionTotal: orderItems.length,
      shopping: shoppingList(shoppingRecipes, statuses.inventory, statuses.today),
      /** 每位用餐者的回覆（D20），依加入先後 */
      replies: dinerReplies(profiles.data?.dinerIds ?? [], orderItems, skips.data ?? []),
    }
  }, [session, items.data, skips.data, cooked.data, profiles.data, statuses.byId, statuses.inventory, statuses.today])

  /** 這道菜目前缺的食材名稱（即時依庫存計算；食譜不見了就用快照的 short） */
  function missingNames(entry: MenuEntry): string[] | null {
    const recipe = statuses.byId.get(entry.recipe_id)
    if (!recipe) return entry.short ? [] : null
    return recipe.short ? recipe.missing.map((m) => m.ingredient.name) : null
  }

  function dinerNames(recipeId: string): string[] {
    return (derived.diners.get(recipeId) ?? []).map((id) => profiles.data?.names.get(id) ?? '家人')
  }

  function dinerName(dinerId: string): string {
    return profiles.data?.names.get(dinerId) ?? '家人'
  }

  const sessionLoaded = !session || (items.isSuccess && skips.isSuccess && cooked.isSuccess)
  return {
    session,
    statuses,
    ...derived,
    missingNames,
    dinerNames,
    dinerName,
    dinerCount: profiles.data?.dinerCount ?? 0,
    isPending: latest.isPending || statuses.isPending || profiles.isPending || !sessionLoaded,
    isError: latest.isError || statuses.isError || profiles.isError || items.isError || skips.isError || cooked.isError,
    refetch: () => {
      statuses.refetch()
      void latest.refetch()
      void items.refetch()
      void skips.refetch()
      void cooked.refetch()
      void profiles.refetch()
    },
  }
}

export type OrderOverview = ReturnType<typeof useOrderOverview>
