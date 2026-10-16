// 食譜匯入的驗證與規劃（純函式，不碰資料庫）。SPEC §12。
// 只給 scripts/import-recipes.ts 使用，前端不得引用。

import { RECIPE_CATEGORIES, isRecipeCategory } from '../src/lib/categories.ts'
import { INGREDIENT_CATEGORIES } from '../src/lib/ingredient-categories.ts'
import { parseVideoUrl } from '../src/lib/video-url.ts'

export type ExistingIngredient = { id: string; name: string; is_seasoning: boolean }

export type NewIngredient = {
  name: string
  category: string
  unit: string
  is_seasoning: boolean
  default_shelf_life_days: number | null
}

export type PlannedRecipe = {
  name: string
  description: string | null
  category: string
  prepSteps: string[]
  steps: string[]
  /** 食材名稱皆已正規化，且確認存在（資料庫或本次新增） */
  ingredients: { name: string; quantity: number }[]
  seasonings: string[]
  video_url: string | null
}

export type ImportPlan = {
  newIngredients: NewIngredient[]
  skippedIngredients: string[]
  recipes: PlannedRecipe[]
  skippedRecipes: string[]
}

export type PlanResult = { ok: true; plan: ImportPlan } | { ok: false; errors: string[] }

/** 名稱比對：去頭尾空白、全形半形正規化（NFKC） */
export function normalizeName(name: string): string {
  return name.normalize('NFKC').trim()
}

type Obj = Record<string, unknown>

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && normalizeName(value) !== '' ? normalizeName(value) : null
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

const RECIPE_CATEGORY_TEXT = RECIPE_CATEGORIES.join('／')
const INGREDIENT_CATEGORY_TEXT = INGREDIENT_CATEGORIES.join('／')

function parseIngredients(raw: unknown, errors: string[]): NewIngredient[] {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) {
    errors.push('ingredients 必須是陣列')
    return []
  }
  const result: NewIngredient[] = []
  const seen = new Set<string>()
  raw.forEach((item: unknown, index) => {
    const where = `ingredients 第 ${index + 1} 項`
    if (!isObj(item)) {
      errors.push(`${where}：必須是物件`)
      return
    }
    const name = nonEmptyString(item.name)
    if (!name) {
      errors.push(`${where}：缺少 name`)
      return
    }
    const label = `${where}「${name}」`
    if (seen.has(name)) errors.push(`${label}：檔內重複宣告`)
    seen.add(name)

    const category = nonEmptyString(item.category)
    if (!category || !(INGREDIENT_CATEGORIES as readonly string[]).includes(category)) {
      errors.push(`${label}：category 必須是 ${INGREDIENT_CATEGORY_TEXT} 其中之一`)
    }
    const unit = nonEmptyString(item.unit)
    if (!unit) errors.push(`${label}：缺少 unit`)
    if (typeof item.is_seasoning !== 'boolean') errors.push(`${label}：is_seasoning 必須是 true 或 false`)
    const days = item.default_shelf_life_days
    if (days !== undefined && days !== null && !(Number.isInteger(days) && isPositiveNumber(days))) {
      errors.push(`${label}：default_shelf_life_days 必須是大於 0 的整數，或省略`)
    }

    result.push({
      name,
      category: category ?? '',
      unit: unit ?? '',
      is_seasoning: item.is_seasoning === true,
      default_shelf_life_days: isPositiveNumber(days) ? days : null,
    })
  })
  return result
}

/** 步驟陣列：省略視為空陣列，去掉空白步驟；格式不對時記下 error */
function parseSteps(raw: unknown, error: string, errors: string[]): string[] {
  const value = raw ?? []
  if (!Array.isArray(value) || !value.every((s): s is string => typeof s === 'string')) {
    errors.push(error)
    return []
  }
  return value.map((s) => s.trim()).filter((s) => s !== '')
}

/**
 * 驗證匯入檔並規劃要寫入的內容。任何錯誤都整批拒絕（ok: false），
 * 錯誤訊息指出第幾道菜、哪個欄位、第幾項。
 */
export function planImport(
  raw: unknown,
  existing: { ingredients: readonly ExistingIngredient[]; recipeNames: readonly string[] },
): PlanResult {
  const errors: string[] = []
  if (!isObj(raw)) return { ok: false, errors: ['檔案內容必須是 JSON 物件'] }
  if (raw.version !== 1) errors.push('version 必須是 1')

  // 可引用的食材：資料庫既有 ＋ 檔內宣告的新食材（名稱已存在者以資料庫為準）
  const known = new Map<string, { is_seasoning: boolean }>()
  for (const ingredient of existing.ingredients) known.set(normalizeName(ingredient.name), ingredient)

  const newIngredients: NewIngredient[] = []
  const skippedIngredients: string[] = []
  for (const ingredient of parseIngredients(raw.ingredients, errors)) {
    if (known.has(ingredient.name)) {
      skippedIngredients.push(ingredient.name)
    } else {
      newIngredients.push(ingredient)
      known.set(ingredient.name, ingredient)
    }
  }

  const existingRecipes = new Set(existing.recipeNames.map(normalizeName))
  const recipes: PlannedRecipe[] = []
  const skippedRecipes: string[] = []
  const seenRecipes = new Set<string>()

  if (!Array.isArray(raw.recipes)) {
    errors.push('recipes 必須是陣列')
  } else {
    raw.recipes.forEach((item: unknown, index) => {
      const where = `第 ${index + 1} 道菜`
      if (!isObj(item)) {
        errors.push(`${where}：必須是物件`)
        return
      }
      const name = nonEmptyString(item.name)
      if (!name) {
        errors.push(`${where}：缺少 name`)
        return
      }
      const label = `${where}「${name}」`
      if (seenRecipes.has(name)) errors.push(`${label}：菜名在檔內重複`)
      seenRecipes.add(name)

      if (item.description !== undefined && item.description !== null && typeof item.description !== 'string') {
        errors.push(`${label}：description 必須是文字，或省略`)
      }
      let videoUrl: string | null = null
      if (item.video_url !== undefined && item.video_url !== null) {
        const video = typeof item.video_url === 'string' ? parseVideoUrl(item.video_url) : null
        if (video?.ok) videoUrl = video.url
        else errors.push(`${label}：video_url 必須是 http:// 或 https:// 開頭的網址，或省略`)
      }
      const category = typeof item.category === 'string' ? normalizeName(item.category) : ''
      if (!isRecipeCategory(category)) {
        errors.push(`${label}：category 必須是 ${RECIPE_CATEGORY_TEXT} 其中之一`)
      }

      const usedNames = new Set<string>()
      const ingredients: PlannedRecipe['ingredients'] = []
      if (!Array.isArray(item.ingredients)) {
        errors.push(`${label}：ingredients 必須是陣列（沒有主要食材就寫 []）`)
      } else {
        item.ingredients.forEach((line: unknown, i) => {
          const at = `${label} ingredients 第 ${i + 1} 項`
          if (!isObj(line)) {
            errors.push(`${at}：必須是 { "name": ..., "quantity": ... }`)
            return
          }
          const ingredientName = nonEmptyString(line.name)
          if (!ingredientName) {
            errors.push(`${at}：缺少 name`)
            return
          }
          const atName = `${at}「${ingredientName}」`
          const found = known.get(ingredientName)
          if (!found) {
            errors.push(`${atName}：找不到這個食材（資料庫和檔案的 ingredients 都沒有）`)
          } else if (found.is_seasoning) {
            errors.push(`${atName}：這是調味料，請放到 seasonings，且不要帶數量`)
          }
          if (!isPositiveNumber(line.quantity)) {
            errors.push(`${atName}：主要食材必須有大於 0 的 quantity`)
          }
          if (usedNames.has(ingredientName)) errors.push(`${atName}：同一道菜重複`)
          usedNames.add(ingredientName)
          if (isPositiveNumber(line.quantity)) ingredients.push({ name: ingredientName, quantity: line.quantity })
        })
      }

      const seasonings: string[] = []
      const rawSeasonings = item.seasonings ?? []
      if (!Array.isArray(rawSeasonings)) {
        errors.push(`${label}：seasonings 必須是名稱字串陣列`)
      } else {
        rawSeasonings.forEach((entry: unknown, i) => {
          const at = `${label} seasonings 第 ${i + 1} 項`
          if (isObj(entry)) {
            errors.push(`${at}：調味料不帶數量，請只寫名稱字串，例如 "醬油"`)
            return
          }
          const seasoningName = nonEmptyString(entry)
          if (!seasoningName) {
            errors.push(`${at}：必須是名稱字串`)
            return
          }
          const atName = `${at}「${seasoningName}」`
          const found = known.get(seasoningName)
          if (!found) {
            errors.push(`${atName}：找不到這個食材（資料庫和檔案的 ingredients 都沒有）`)
          } else if (!found.is_seasoning) {
            errors.push(`${atName}：不是調味料，請放到 ingredients 並填 quantity`)
          }
          if (usedNames.has(seasoningName)) errors.push(`${atName}：同一道菜重複`)
          usedNames.add(seasoningName)
          seasonings.push(seasoningName)
        })
      }

      const prepSteps = parseSteps(item.prep_steps, `${label}：prep_steps 必須是文字陣列，或省略`, errors)
      const steps = parseSteps(item.steps, `${label}：steps 必須是文字陣列（沒有做法就寫 []）`, errors)

      if (existingRecipes.has(name)) {
        skippedRecipes.push(name)
        return
      }
      const description = typeof item.description === 'string' ? item.description.trim() : ''
      recipes.push({ name, description: description === '' ? null : description, category, prepSteps, steps, ingredients, seasonings, video_url: videoUrl })
    })
  }

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, plan: { newIngredients, skippedIngredients, recipes, skippedRecipes } }
}
