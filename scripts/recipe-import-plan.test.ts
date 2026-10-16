import { describe, expect, it } from 'vitest'
import example from '../docs/recipes.import.example.json'
import type { ExistingIngredient } from './recipe-import-plan.ts'
import { normalizeName, planImport } from './recipe-import-plan.ts'

/** 資料庫既有食材（seed 的一部分） */
const DB_INGREDIENTS: ExistingIngredient[] = [
  { id: '1', name: '雞胸肉', is_seasoning: false },
  { id: '2', name: '老薑', is_seasoning: false },
  { id: '3', name: '九層塔', is_seasoning: false },
  { id: '4', name: '雞蛋', is_seasoning: false },
  { id: '5', name: '青蔥', is_seasoning: false },
  { id: '6', name: '醬油', is_seasoning: true },
  { id: '7', name: '米酒', is_seasoning: true },
  { id: '8', name: '麻油', is_seasoning: true },
  { id: '9', name: '鹽', is_seasoning: true },
]

const EMPTY_DB = { ingredients: DB_INGREDIENTS, recipeNames: [] }

function recipe(overrides: Record<string, unknown>) {
  return { name: '蔥蛋', category: '蛋豆', ingredients: [{ name: '雞蛋', quantity: 3 }], seasonings: ['鹽'], steps: [], ...overrides }
}

function errorsOf(raw: unknown, existing = EMPTY_DB): string[] {
  const result = planImport(raw, existing)
  return result.ok ? [] : result.errors
}

describe('planImport：範例檔', () => {
  it('列出將新增的食材與食譜', () => {
    const result = planImport(example, EMPTY_DB)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.newIngredients.map((i) => i.name)).toEqual(['冰糖'])
    expect(result.plan.recipes.map((r) => r.name)).toEqual(['三杯雞胸肉', '蔥蛋'])
    expect(result.plan.recipes[0]?.seasonings).toEqual(['醬油', '米酒', '麻油', '冰糖'])
    expect(result.plan.recipes[0]?.steps).toHaveLength(5)
    expect(result.plan.skippedRecipes).toEqual([])
  })

  it('重跑時已存在的食譜與食材被略過，不會重複', () => {
    const afterFirstRun = {
      ingredients: [...DB_INGREDIENTS, { id: '10', name: '冰糖', is_seasoning: true }],
      recipeNames: ['三杯雞胸肉', '蔥蛋'],
    }
    const result = planImport(example, afterFirstRun)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.newIngredients).toEqual([])
    expect(result.plan.skippedIngredients).toEqual(['冰糖'])
    expect(result.plan.recipes).toEqual([])
    expect(result.plan.skippedRecipes).toEqual(['三杯雞胸肉', '蔥蛋'])
  })
})

describe('planImport：影片連結', () => {
  it('有填就帶入，省略或空白為 null', () => {
    const url = 'https://www.instagram.com/reel/Da2l1I7vHG0/'
    const result = planImport(
      { version: 1, recipes: [recipe({ video_url: ` ${url} ` }), recipe({ name: '炒蛋' }), recipe({ name: '煎蛋', video_url: '' })] },
      EMPTY_DB,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.recipes.map((r) => r.video_url)).toEqual([url, null, null])
  })
})

describe('planImport：備料', () => {
  it('有填就帶入並去掉空白步驟，省略為空陣列', () => {
    const result = planImport(
      { version: 1, recipes: [recipe({ prep_steps: [' 雞蛋打散 ', ''] }), recipe({ name: '炒蛋' })] },
      EMPTY_DB,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.recipes.map((r) => r.prepSteps)).toEqual([['雞蛋打散'], []])
  })

  it('prep_steps 不是文字陣列', () => {
    expect(errorsOf({ version: 1, recipes: [recipe({ prep_steps: '切菜' })] })).toEqual([
      '第 1 道菜「蔥蛋」：prep_steps 必須是文字陣列，或省略',
    ])
  })
})

describe('planImport：名稱比對', () => {
  it('去頭尾空白、全形半形正規化後比對', () => {
    expect(normalizeName('  ＸＯ醬　')).toBe('XO醬')
    const db = { ingredients: [...DB_INGREDIENTS, { id: 'x', name: 'XO醬', is_seasoning: true }], recipeNames: ['蔥蛋'] }
    const result = planImport(
      { version: 1, recipes: [recipe({ name: ' 蔥蛋 ' }), recipe({ name: '炒蛋', seasonings: ['ＸＯ醬 '] })] },
      db,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.plan.skippedRecipes).toEqual(['蔥蛋'])
    expect(result.plan.recipes[0]?.seasonings).toEqual(['XO醬'])
  })
})

describe('planImport：格式錯誤整批拒絕並指出哪道菜哪一項', () => {
  it('食材名稱對不到', () => {
    const errors = errorsOf({
      version: 1,
      recipes: [recipe({}), recipe({ name: '三杯雞', category: '肉類', ingredients: [{ name: '雞胸肉', quantity: 300 }, { name: '老姜', quantity: 3 }] })],
    })
    expect(errors).toEqual(['第 2 道菜「三杯雞」 ingredients 第 2 項「老姜」：找不到這個食材（資料庫和檔案的 ingredients 都沒有）'])
  })

  it('非調味料沒數量、數量為 0', () => {
    const errors = errorsOf({
      version: 1,
      recipes: [recipe({ ingredients: [{ name: '雞蛋' }, { name: '青蔥', quantity: 0 }] })],
    })
    expect(errors).toEqual([
      '第 1 道菜「蔥蛋」 ingredients 第 1 項「雞蛋」：主要食材必須有大於 0 的 quantity',
      '第 1 道菜「蔥蛋」 ingredients 第 2 項「青蔥」：主要食材必須有大於 0 的 quantity',
    ])
  })

  it('調味料帶數量', () => {
    const errors = errorsOf({ version: 1, recipes: [recipe({ seasonings: [{ name: '鹽', quantity: 1 }] })] })
    expect(errors).toEqual(['第 1 道菜「蔥蛋」 seasonings 第 1 項：調味料不帶數量，請只寫名稱字串，例如 "醬油"'])
  })

  it('調味料放在 ingredients、非調味料放在 seasonings', () => {
    const errors = errorsOf({
      version: 1,
      recipes: [recipe({ ingredients: [{ name: '醬油', quantity: 1 }], seasonings: ['雞蛋'] })],
    })
    expect(errors).toEqual([
      '第 1 道菜「蔥蛋」 ingredients 第 1 項「醬油」：這是調味料，請放到 seasonings，且不要帶數量',
      '第 1 道菜「蔥蛋」 seasonings 第 1 項「雞蛋」：不是調味料，請放到 ingredients 並填 quantity',
    ])
  })

  it('分類不在七種之內', () => {
    expect(errorsOf({ version: 1, recipes: [recipe({ category: '主食' })] })).toEqual([
      '第 1 道菜「蔥蛋」：category 必須是 肉類／海鮮／蔬菜／蛋豆／飯麵／湯品／其他 其中之一',
    ])
  })

  it('檔內菜名重複、同一道菜食材重複', () => {
    const errors = errorsOf({
      version: 1,
      recipes: [recipe({}), recipe({ ingredients: [{ name: '雞蛋', quantity: 1 }, { name: '雞蛋', quantity: 2 }] })],
    })
    expect(errors).toEqual([
      '第 2 道菜「蔥蛋」：菜名在檔內重複',
      '第 2 道菜「蔥蛋」 ingredients 第 2 項「雞蛋」：同一道菜重複',
    ])
  })

  it('video_url 不是 http(s) 網址', () => {
    expect(errorsOf({ version: 1, recipes: [recipe({ video_url: 'instagram.com/reel/abc' })] })).toEqual([
      '第 1 道菜「蔥蛋」：video_url 必須是 http:// 或 https:// 開頭的網址，或省略',
    ])
    expect(errorsOf({ version: 1, recipes: [recipe({ video_url: 123 })] })).toHaveLength(1)
  })

  it('version 錯誤、recipes 不是陣列', () => {
    expect(errorsOf({ version: 2, recipes: {} })).toEqual(['version 必須是 1', 'recipes 必須是陣列'])
  })

  it('新食材宣告缺欄位', () => {
    const errors = errorsOf({ version: 1, ingredients: [{ name: '鮭魚', category: '魚', unit: '' }], recipes: [] })
    expect(errors).toEqual([
      'ingredients 第 1 項「鮭魚」：category 必須是 肉類／海鮮／蛋奶／蔬菜／主食／調味料／其他 其中之一',
      'ingredients 第 1 項「鮭魚」：缺少 unit',
      'ingredients 第 1 項「鮭魚」：is_seasoning 必須是 true 或 false',
    ])
  })

  it('有任何錯誤時不回傳任何計畫（整批拒絕）', () => {
    const result = planImport({ version: 1, recipes: [recipe({}), recipe({ name: '壞的', category: 'x' })] }, EMPTY_DB)
    expect(result.ok).toBe(false)
  })
})
