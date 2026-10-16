import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RecipeCategory } from '../../lib/categories'
import type { RecipeLine } from '../../lib/makeable'
import { supabase } from '../../lib/supabase'
import type { Json, Tables } from '../../types/database'
import type { Ingredient } from '../inventory/use-ingredients'

type RecipeRow = Tables<'recipes'>

export type Recipe = Omit<RecipeRow, 'steps' | 'prep_steps'> & {
  prepSteps: string[]
  steps: string[]
  /** 非調味料在前，調味料在後；各自依名稱 */
  lines: (RecipeLine & { ingredient: Ingredient })[]
}

const RECIPES_KEY = ['recipes'] as const
const SELECT = '*, recipe_ingredients(quantity, ingredient:ingredients(*))'

type Fetched = RecipeRow & { recipe_ingredients: { quantity: number | null; ingredient: Ingredient }[] }

function parseSteps(steps: Json): string[] {
  return Array.isArray(steps) ? steps.filter((s): s is string => typeof s === 'string') : []
}

function toRecipe({ recipe_ingredients, prep_steps, steps, ...row }: Fetched): Recipe {
  const lines = [...recipe_ingredients].sort(
    (a, b) =>
      Number(a.ingredient.is_seasoning) - Number(b.ingredient.is_seasoning) ||
      a.ingredient.name.localeCompare(b.ingredient.name, 'zh-Hant'),
  )
  return { ...row, prepSteps: parseSteps(prep_steps), steps: parseSteps(steps), lines }
}

export function useRecipes() {
  return useQuery({
    queryKey: RECIPES_KEY,
    queryFn: async (): Promise<Recipe[]> => {
      const { data, error } = await supabase.from('recipes').select(SELECT).order('name')
      if (error) throw error
      return data.map(toRecipe)
    },
  })
}

export function useRecipe(id: string | undefined) {
  return useQuery({
    queryKey: [...RECIPES_KEY, id],
    enabled: Boolean(id),
    queryFn: async (): Promise<Recipe | null> => {
      const { data, error } = await supabase
        .from('recipes')
        .select(SELECT)
        .eq('id', id ?? '')
        .maybeSingle()
      if (error) throw error
      return data && toRecipe(data)
    },
  })
}

export type RecipeInput = {
  name: string
  description: string | null
  category: RecipeCategory
  /** 備料（下鍋前的準備） */
  prep_steps: string[]
  steps: string[]
  /** 調味料 quantity 為 null */
  lines: { ingredient_id: string; quantity: number | null }[]
  /** 做菜影片網址（SPEC D18），null＝沒有 */
  video_url: string | null
}

/** 新增或修改食譜與食材：由資料庫函式 save_recipe 在同一個交易內寫入，不會留下半成品 */
export function useSaveRecipe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: RecipeInput }): Promise<string> => {
      const { data, error } = await supabase.rpc('save_recipe', {
        p_id: id,
        p_name: input.name,
        p_description: input.description ?? undefined,
        p_category: input.category,
        p_prep_steps: input.prep_steps,
        p_steps: input.steps,
        p_lines: input.lines,
        p_video_url: input.video_url ?? undefined,
      })
      if (error) throw error
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: RECIPES_KEY })
    },
  })
}

/** 停用＝刪除（SPEC §11：不實際刪除，避免歷史單遺失名稱）；也可重新啟用 */
export function useSetRecipeActive() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from('recipes').update({ is_active: active }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: RECIPES_KEY })
    },
  })
}
