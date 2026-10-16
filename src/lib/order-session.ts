import type { RecipeCategory } from './categories'
import { isRecipeCategory } from './categories'
import { sortForMenu } from './makeable'

// 點餐單的菜單快照與候選菜（SPEC D6、D15、D16、§5.6–5.10）

export type OrderMode = 'pick' | 'fixed'

/** menu_snapshot 的一項（欄位名稱照資料庫） */
export type MenuEntry = {
  recipe_id: string
  name: string
  description: string | null
  category: RecipeCategory
  /** 開單當下食材不足 */
  short: boolean
  /** 開單當下使用了快到期食材 */
  uses_expiring: boolean
  /** fixed 單中廚師選的主菜單；pick 單恆為 false */
  chef_pick: boolean
}

export type MenuSource = {
  id: string
  name: string
  description: string | null
  category: string
  short: boolean
  usesExpiring: boolean
}

/**
 * 組成開單的菜單快照：所有傳入的（啟用中）食譜，依 §5.6 排序。
 * chefPicks 只在 fixed 模式使用；pick 模式傳 null，chef_pick 一律 false。
 */
export function buildMenuSnapshot(recipes: readonly MenuSource[], chefPicks: ReadonlySet<string> | null): MenuEntry[] {
  return sortForMenu(recipes).map((r) => ({
    recipe_id: r.id,
    name: r.name,
    description: r.description,
    category: isRecipeCategory(r.category) ? r.category : '其他',
    short: r.short,
    uses_expiring: r.usesExpiring,
    chef_pick: chefPicks?.has(r.id) ?? false,
  }))
}

type Obj = Record<string, unknown>

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 讀取資料庫的 menu_snapshot；格式不對的項目略過 */
export function parseMenuSnapshot(value: unknown): MenuEntry[] {
  if (!Array.isArray(value)) return []
  return value.filter(isObj).flatMap((m): MenuEntry[] => {
    if (typeof m.recipe_id !== 'string' || typeof m.name !== 'string') return []
    const category = typeof m.category === 'string' && isRecipeCategory(m.category) ? m.category : '其他'
    return [
      {
        recipe_id: m.recipe_id,
        name: m.name,
        description: typeof m.description === 'string' && m.description !== '' ? m.description : null,
        category,
        short: m.short === true,
        uses_expiring: m.uses_expiring === true,
        chef_pick: m.chef_pick === true,
      },
    ]
  })
}

export type OrderedItem = { recipe_id: string; diner_id: string }

/** 候選菜＝廚師主菜單（chef_pick）∪ 至少一人點的菜；依菜單順序 */
export function candidateIds(menu: readonly MenuEntry[], items: readonly OrderedItem[]): string[] {
  const ordered = new Set(items.map((i) => i.recipe_id))
  return menu.filter((m) => m.chef_pick || ordered.has(m.recipe_id)).map((m) => m.recipe_id)
}

/**
 * 待買清單要算的菜（§5.10）：未確認時為候選菜；已確認時為 final_menu；再扣掉已做過的。
 */
export function pendingRecipeIds(
  finalMenu: readonly string[] | null,
  menu: readonly MenuEntry[],
  items: readonly OrderedItem[],
  cookedIds: ReadonlySet<string>,
): string[] {
  const base = finalMenu ?? candidateIds(menu, items)
  return base.filter((id) => !cookedIds.has(id))
}

/** 每道菜由哪些人點（依點餐時間先後，不重複） */
export function dinersByRecipe(items: readonly OrderedItem[]): Map<string, string[]> {
  const result = new Map<string, string[]>()
  for (const { recipe_id, diner_id } of items) {
    const diners = result.get(recipe_id) ?? []
    if (!diners.includes(diner_id)) diners.push(diner_id)
    result.set(recipe_id, diners)
  }
  return result
}

/** 依菜色彙總的顯示順序：點的人多的在前，同人數依菜單順序 */
export function sortByOrderCount<T extends { recipe_id: string }>(
  entries: readonly T[],
  diners: ReadonlyMap<string, readonly string[]>,
): T[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) =>
        (diners.get(b.entry.recipe_id)?.length ?? 0) - (diners.get(a.entry.recipe_id)?.length ?? 0) || a.index - b.index,
    )
    .map(({ entry }) => entry)
}

/**
 * 用餐者在這張單「吃過」的菜（回饋與評分的對象，SPEC §4 ③）：
 * 有 final_menu 就是 final_menu 全部；被新單強制結束（null）時退回廚師選的菜＋她自己點的。
 * 依菜單順序。
 */
export function eatenRecipeIds(
  finalMenu: readonly string[] | null,
  menu: readonly MenuEntry[],
  myRecipeIds: ReadonlySet<string>,
): string[] {
  if (finalMenu) {
    const finals = new Set(finalMenu)
    return menu.filter((m) => finals.has(m.recipe_id)).map((m) => m.recipe_id)
  }
  return menu.filter((m) => m.chef_pick || myRecipeIds.has(m.recipe_id)).map((m) => m.recipe_id)
}
