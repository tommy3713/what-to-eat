import { useMemo, useState } from 'react'
import { Outlet, useLocation, useParams } from 'react-router'
import { BackHeader } from '../../components/ui/BackHeader'
import { FullScreenStatus } from '../../components/ui/FullScreenStatus'
import { InlineStatus } from '../../components/ui/InlineStatus'
import type { Ingredient } from '../inventory/use-ingredients'
import { useIngredients } from '../inventory/use-ingredients'
import type { InventoryItem } from '../inventory/use-inventory'
import { useInventory } from '../inventory/use-inventory'
import { useToday } from '../inventory/use-today'
import type { RecipeDraft } from './recipe-draft'
import { RecipeDraftContext, draftFromRecipe, returnPathFrom } from './recipe-draft'
import type { Recipe } from './use-recipes'
import { useRecipe } from './use-recipes'

type ProviderProps = { recipe: Recipe | null; ingredients: Ingredient[]; inventory: InventoryItem[] }

function DraftProvider({ recipe, ingredients, inventory }: ProviderProps) {
  const today = useToday()
  const location = useLocation()
  const [draft, setDraft] = useState<RecipeDraft>(() => draftFromRecipe(recipe))
  // 只看進入時的 state：切到選擇頁再回來時 state 已經不在了
  const [returnTo] = useState(() => returnPathFrom(location.state))
  const ingredientsById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients])

  const value = useMemo(
    () => ({
      draft,
      update: (patch: Partial<RecipeDraft>) => setDraft((d) => ({ ...d, ...patch })),
      recipe,
      ingredients,
      ingredientsById,
      inventory,
      today,
      returnTo,
    }),
    [draft, recipe, ingredients, ingredientsById, inventory, today, returnTo],
  )

  return (
    <RecipeDraftContext.Provider value={value}>
      <Outlet />
    </RecipeDraftContext.Provider>
  )
}

/**
 * /chef/recipes/new、/chef/recipes/:id 與其下的食材／調味料選擇頁。
 * 編輯中的內容放在這一層，切到選擇頁再回來不會遺失。
 */
export function RecipeDraftLayout() {
  const { id } = useParams()
  const recipe = useRecipe(id)
  const ingredients = useIngredients()
  const inventory = useInventory()

  const recipePending = id !== undefined && recipe.isPending
  if (recipePending || ingredients.isPending || inventory.isPending) return <FullScreenStatus kind="loading" />
  if (recipe.isError || ingredients.isError || inventory.isError) {
    return (
      <FullScreenStatus
        kind="error"
        message="讀取食譜失敗。"
        onRetry={() => {
          void recipe.refetch()
          void ingredients.refetch()
          void inventory.refetch()
        }}
      />
    )
  }
  if (id !== undefined && !recipe.data) {
    return (
      <div className="flex min-h-dvh flex-col pt-safe-top">
        <BackHeader title="編輯食譜" to="/chef/recipes" backLabel="返回食譜" />
        <InlineStatus kind="empty" title="找不到這道食譜" />
      </div>
    )
  }

  // key：換一道食譜時重設草稿
  return (
    <DraftProvider
      key={id ?? 'new'}
      recipe={recipe.data ?? null}
      ingredients={ingredients.data}
      inventory={inventory.data}
    />
  )
}
