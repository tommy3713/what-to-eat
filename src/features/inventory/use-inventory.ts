import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '../../types/database'
import type { Ingredient } from './use-ingredients'

export type InventoryItem = Tables<'inventory_items'> & { ingredient: Ingredient }

const INVENTORY_KEY = ['inventory'] as const
const SELECT = '*, ingredient:ingredients(*)'

export function useInventory() {
  return useQuery({
    queryKey: INVENTORY_KEY,
    queryFn: async (): Promise<InventoryItem[]> => {
      const { data, error } = await supabase.from('inventory_items').select(SELECT).order('expires_on')
      if (error) throw error
      return data
    },
  })
}

export function useInventoryItem(id: string) {
  return useQuery({
    queryKey: [...INVENTORY_KEY, id],
    queryFn: async (): Promise<InventoryItem | null> => {
      const { data, error } = await supabase.from('inventory_items').select(SELECT).eq('id', id).maybeSingle()
      if (error) throw error
      return data
    },
  })
}

function useInvalidateInventory() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: INVENTORY_KEY })
}

export function useAddInventory() {
  const invalidate = useInvalidateInventory()
  return useMutation({
    mutationFn: async (values: TablesInsert<'inventory_items'>) => {
      const { error } = await supabase.from('inventory_items').insert(values)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useUpdateInventory() {
  const invalidate = useInvalidateInventory()
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: TablesUpdate<'inventory_items'> }) => {
      const { error } = await supabase.from('inventory_items').update(values).eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })
}

export function useDeleteInventory() {
  const invalidate = useInvalidateInventory()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('inventory_items').delete().eq('id', id)
      if (error) throw error
    },
    // 不等重新讀取，讓頁面先離開，避免刪除後閃一下「找不到這筆庫存」
    onSuccess: () => {
      void invalidate()
    },
  })
}
