import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RecipeCategory } from '../../lib/categories'
import type { RecipeLine } from '../../lib/makeable'
import { supabase } from '../../lib/supabase'
import type { Json, Tables } from '../../types/database'
import type { Ingredient } from '../inventory/use-ingredients'

type RecipeRow = Tables<'recipes'>

export type Recipe = Omit<RecipeRow, 'steps'> & {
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

function toRecipe({ recipe_ingredients, steps, ...row }: Fetched): Recipe {
  const lines = [...recipe_ingredients].sort(
    (a, b) =>
      Number(a.ingredient.is_seasoning) - Number(b.ingredient.is_seasoning) ||
      a.ingredient.name.localeCompare(b.ingredient.name, 'zh-Hant'),
  )
  return { ...row, steps: parseSteps(steps), lines }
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
  steps: string[]
  /** 調味料 quantity 為 null */
  lines: { ingredient_id: string; quantity: number | null }[]
}

/**
 * 新增或修改食譜與食材。
 * 新增：先建食譜再寫食材，食材寫入失敗就刪掉剛建的食譜，避免留下沒有食材的半成品。
 * 修改：先 upsert 新的食材組合，再刪掉被移除的，任一步失敗都不會讓食譜變成沒有食材。
 */
export function useSaveRecipe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: RecipeInput }): Promise<string> => {
      const values = {
        name: input.name,
        description: input.description,
        category: input.category,
        steps: input.steps,
      }

      if (!id) {
        const { data, error } = await supabase.from('recipes').insert(values).select('id').single()
        if (error) throw error
        if (input.lines.length > 0) {
          const { error: linesError } = await supabase
            .from('recipe_ingredients')
            .insert(input.lines.map((line) => ({ ...line, recipe_id: data.id })))
          if (linesError) {
            await supabase.from('recipes').delete().eq('id', data.id)
            throw linesError
          }
        }
        return data.id
      }

      const { error } = await supabase.from('recipes').update(values).eq('id', id)
      if (error) throw error
      if (input.lines.length > 0) {
        const { error: upsertError } = await supabase
          .from('recipe_ingredients')
          .upsert(input.lines.map((line) => ({ ...line, recipe_id: id })))
        if (upsertError) throw upsertError
      }
      let remove = supabase.from('recipe_ingredients').delete().eq('recipe_id', id)
      if (input.lines.length > 0) {
        remove = remove.not('ingredient_id', 'in', `(${input.lines.map((l) => l.ingredient_id).join(',')})`)
      }
      const { error: removeError } = await remove
      if (removeError) throw removeError
      return id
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
