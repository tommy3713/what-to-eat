import { describe, expect, it } from 'vitest'
import type { IngredientInfo, StockBatch } from './makeable'
import type { ShoppingRecipe } from './shopping'
import { shoppingList, shoppingText } from './shopping'

const TODAY = '2026-10-16'

const chicken: IngredientInfo = { id: 'chicken', name: '雞胸肉', unit: 'g', is_seasoning: false }
const garlic: IngredientInfo = { id: 'garlic', name: '大蒜', unit: '瓣', is_seasoning: false }
const steak: IngredientInfo = { id: 'steak', name: '牛排', unit: '片', is_seasoning: false }
const soy: IngredientInfo = { id: 'soy', name: '醬油', unit: '瓶', is_seasoning: true }
const pepper: IngredientInfo = { id: 'pepper', name: '黑胡椒', unit: '罐', is_seasoning: true }

const threeCup: ShoppingRecipe = {
  id: 'three-cup',
  name: '三杯雞胸肉',
  lines: [
    { ingredient: chicken, quantity: 300 },
    { ingredient: garlic, quantity: 6 },
    { ingredient: soy, quantity: null },
  ],
}

const steakDish: ShoppingRecipe = {
  id: 'steak-dish',
  name: '煎牛排',
  lines: [
    { ingredient: steak, quantity: 1 },
    { ingredient: garlic, quantity: 2 },
    { ingredient: pepper, quantity: null },
    { ingredient: soy, quantity: null },
  ],
}

function batch(ingredient_id: string, quantity: number, expires_on = '2026-10-30'): StockBatch {
  return { ingredient_id, quantity, expires_on }
}

describe('shoppingList', () => {
  it('同一食材被多道菜使用時加總，再扣掉庫存', () => {
    const inventory = [batch('chicken', 300), batch('garlic', 6), batch('soy', 1), batch('pepper', 1)]
    const list = shoppingList([threeCup, steakDish], inventory, TODAY)
    expect(list).toEqual([
      {
        ingredient: garlic,
        isSeasoning: false,
        need: 8,
        have: 6,
        buy: 2,
        usedIn: [
          { recipeName: '三杯雞胸肉', quantity: 6 },
          { recipeName: '煎牛排', quantity: 2 },
        ],
      },
      {
        ingredient: steak,
        isSeasoning: false,
        need: 1,
        have: 0,
        buy: 1,
        usedIn: [{ recipeName: '煎牛排', quantity: 1 }],
      },
    ])
  })

  it('庫存足夠時清單為空', () => {
    const inventory = [batch('chicken', 500), batch('garlic', 10), batch('soy', 0.5)]
    expect(shoppingList([threeCup], inventory, TODAY)).toEqual([])
  })

  it('同食材多批次合併計算庫存', () => {
    const inventory = [batch('chicken', 200), batch('chicken', 100, '2026-10-18'), batch('garlic', 6), batch('soy', 1)]
    expect(shoppingList([threeCup], inventory, TODAY)).toEqual([])
  })

  it('已過期的批次不算庫存', () => {
    const inventory = [batch('chicken', 300, '2026-10-15'), batch('garlic', 6), batch('soy', 1)]
    const list = shoppingList([threeCup], inventory, TODAY)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ ingredient: chicken, need: 300, have: 0, buy: 300 })
  })

  it('調味料只看有沒有，不帶數量；多道菜共用時只列一次', () => {
    const inventory = [batch('chicken', 300), batch('garlic', 8), batch('steak', 1), batch('pepper', 1)]
    expect(shoppingList([threeCup, steakDish], inventory, TODAY)).toEqual([
      { ingredient: soy, isSeasoning: true, usedIn: [{ recipeName: '三杯雞胸肉' }, { recipeName: '煎牛排' }] },
    ])
  })

  it('非調味料在前、調味料在後，各自依名稱（筆畫）排序', () => {
    const list = shoppingList([steakDish], [], TODAY)
    expect(list.map((i) => i.ingredient.name)).toEqual(['大蒜', '牛排', '黑胡椒', '醬油'])
  })

  it('沒有待做的菜時清單為空（已做過的菜由呼叫端排除，見 pendingRecipeIds）', () => {
    expect(shoppingList([], [], TODAY)).toEqual([])
  })
})

describe('shoppingText', () => {
  it('每行「品名 數量單位」，調味料只寫品名', () => {
    const list = shoppingList([steakDish], [batch('garlic', 1)], TODAY)
    expect(shoppingText(list)).toBe('大蒜 1瓣\n牛排 1片\n黑胡椒\n醬油')
  })
})
