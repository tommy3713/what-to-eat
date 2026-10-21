import { createContext, useContext } from 'react'
import type { RecipeCategory } from '../../lib/categories'
import { DEFAULT_RECIPE_CATEGORY, isRecipeCategory } from '../../lib/categories'
import { formatQuantity, parseQuantity } from '../../lib/quantity'
import { parseVideoUrl } from '../../lib/video-url'
import type { Ingredient } from '../inventory/use-ingredients'
import type { InventoryItem } from '../inventory/use-inventory'
import type { Recipe, RecipeInput } from './use-recipes'

/** 編輯中的食譜（編輯頁與兩個選擇頁共用，存檔前不寫入資料庫） */
export type RecipeDraft = {
  name: string
  description: string
  category: RecipeCategory
  /** 主要食材與數量（輸入中的字串） */
  lines: { ingredientId: string; quantity: string }[]
  seasoningIds: string[]
  /** 備料（下鍋前的準備） */
  prepSteps: string[]
  steps: string[]
  /** 做菜影片網址（輸入中的字串，空白＝不填） */
  videoUrl: string
}

export function draftFromRecipe(recipe: Recipe | null): RecipeDraft {
  if (!recipe) {
    return { name: '', description: '', category: DEFAULT_RECIPE_CATEGORY, lines: [], seasoningIds: [], prepSteps: [], steps: [], videoUrl: '' }
  }
  return {
    name: recipe.name,
    description: recipe.description ?? '',
    category: isRecipeCategory(recipe.category) ? recipe.category : DEFAULT_RECIPE_CATEGORY,
    lines: recipe.lines
      .filter((l) => !l.ingredient.is_seasoning)
      .map((l) => ({ ingredientId: l.ingredient.id, quantity: l.quantity === null ? '' : formatQuantity(l.quantity) })),
    seasoningIds: recipe.lines.filter((l) => l.ingredient.is_seasoning).map((l) => l.ingredient.id),
    prepSteps: recipe.prepSteps,
    steps: recipe.steps,
    videoUrl: recipe.video_url ?? '',
  }
}

function cleanSteps(steps: readonly string[]): string[] {
  return steps.map((s) => s.trim()).filter((s) => s !== '')
}

/** 驗證並轉成寫入格式；非調味料數量必填且 > 0，調味料數量一律 null */
export function draftToInput(
  draft: RecipeDraft,
  ingredientsById: ReadonlyMap<string, Ingredient>,
): { ok: true; input: RecipeInput } | { ok: false; error: string } {
  const name = draft.name.trim()
  if (name === '') return { ok: false, error: '請輸入菜名' }

  const lines: RecipeInput['lines'] = []
  for (const line of draft.lines) {
    const quantity = parseQuantity(line.quantity)
    if (quantity === null) {
      const ingredientName = ingredientsById.get(line.ingredientId)?.name ?? '食材'
      return { ok: false, error: `「${ingredientName}」的數量要大於 0` }
    }
    lines.push({ ingredient_id: line.ingredientId, quantity })
  }
  for (const id of draft.seasoningIds) lines.push({ ingredient_id: id, quantity: null })

  const video = parseVideoUrl(draft.videoUrl)
  if (!video.ok) return { ok: false, error: '影片連結要以 http:// 或 https:// 開頭' }

  const description = draft.description.trim()
  return {
    ok: true,
    input: {
      name,
      description: description === '' ? null : description,
      category: draft.category,
      prep_steps: cleanSteps(draft.prepSteps),
      steps: cleanSteps(draft.steps),
      lines,
      video_url: video.url,
    },
  }
}

export type RecipeDraftContextValue = {
  draft: RecipeDraft
  update: (patch: Partial<RecipeDraft>) => void
  /** null＝新增 */
  recipe: Recipe | null
  ingredients: Ingredient[]
  ingredientsById: ReadonlyMap<string, Ingredient>
  inventory: InventoryItem[]
  today: string
  /** 返回、存檔、停用後回到哪裡（預設食譜列表；從唯讀頁進來則回唯讀頁） */
  returnTo: string
}

/** 進入編輯頁時帶的 location.state：返回與存檔後回到哪一頁 */
export type EditReturnState = { returnTo: string }

const RECIPES_PATH = '/chef/recipes'

export function returnPathFrom(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('returnTo' in state)) return RECIPES_PATH
  return typeof state.returnTo === 'string' && state.returnTo.startsWith('/chef/') ? state.returnTo : RECIPES_PATH
}

export const RecipeDraftContext = createContext<RecipeDraftContextValue | null>(null)

export function useRecipeDraft(): RecipeDraftContextValue {
  const value = useContext(RecipeDraftContext)
  if (!value) throw new Error('useRecipeDraft 必須在 RecipeDraftLayout 內使用')
  return value
}

/** 搜尋字在食材主檔找不到同名品項時，回傳可直接新增的名稱；否則 null */
export function newIngredientName(query: string, ingredients: readonly Ingredient[]): string | null {
  const name = query.trim()
  if (name === '') return null
  const lower = name.toLowerCase()
  return ingredients.some((i) => i.name.trim().toLowerCase() === lower) ? null : name
}

/** 在選擇頁新增的食材自動勾起：調味料進調味料，其餘進主要食材（數量待填） */
export function selectCreated(draft: RecipeDraft, created: Ingredient): Partial<RecipeDraft> {
  return created.is_seasoning
    ? { seasoningIds: [...draft.seasoningIds, created.id] }
    : { lines: [...draft.lines, { ingredientId: created.id, quantity: '' }] }
}
