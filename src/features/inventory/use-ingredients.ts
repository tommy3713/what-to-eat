import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables, TablesInsert } from '../../types/database'

export type Ingredient = Tables<'ingredients'>
export type IngredientInput = Omit<TablesInsert<'ingredients'>, 'id' | 'created_at'>

export const INGREDIENTS_KEY = ['ingredients'] as const

export function useIngredients() {
  return useQuery({
    queryKey: INGREDIENTS_KEY,
    queryFn: async (): Promise<Ingredient[]> => {
      const { data, error } = await supabase.from('ingredients').select('*').order('name')
      if (error) throw error
      return data
    },
  })
}

/** 新增或修改食材主檔（入庫頁的「新增品項」流程） */
export function useSaveIngredient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: IngredientInput }): Promise<Ingredient> => {
      const query = id
        ? supabase.from('ingredients').update(values).eq('id', id)
        : supabase.from('ingredients').insert(values)
      const { data, error } = await query.select().single()
      if (error) throw error
      return data
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: INGREDIENTS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['inventory'] }),
      ])
    },
  })
}

/** 名稱重複（unique 違反）時給出明確訊息 */
export function saveIngredientErrorMessage(error: unknown, name: string): string {
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
    return `已經有「${name}」了，換個名稱或直接選它。`
  }
  return '存檔失敗，請再試一次。'
}
