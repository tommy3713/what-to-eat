import { describe, expect, it } from 'vitest'
import type { IngredientInfo, RecipeForCheck, StockBatch } from './makeable'
import { isMakeable, missingFor, sortForMenu, usesExpiring, validStockByIngredient } from './makeable'

const TODAY = '2026-10-13'

const chicken: IngredientInfo = { id: 'chicken', name: '雞胸肉', unit: 'g', is_seasoning: false }
const ginger: IngredientInfo = { id: 'ginger', name: '老薑', unit: '片', is_seasoning: false }
const basil: IngredientInfo = { id: 'basil', name: '九層塔', unit: '把', is_seasoning: false }
const soy: IngredientInfo = { id: 'soy', name: '醬油', unit: '瓶', is_seasoning: true }
const sesame: IngredientInfo = { id: 'sesame', name: '麻油', unit: '瓶', is_seasoning: true }

/** 三杯雞胸肉 */
const threeCup: RecipeForCheck = {
  lines: [
    { ingredient: chicken, quantity: 300 },
    { ingredient: ginger, quantity: 3 },
    { ingredient: basil, quantity: 1 },
    { ingredient: soy, quantity: null },
    { ingredient: sesame, quantity: null },
  ],
}

function batch(ingredient_id: string, quantity: number, expires_on = '2026-10-30'): StockBatch {
  return { ingredient_id, quantity, expires_on }
}

const ENOUGH: StockBatch[] = [
  batch('chicken', 300),
  batch('ginger', 6),
  batch('basil', 1),
  batch('soy', 1),
  batch('sesame', 0.5),
]

describe('missingFor / isMakeable', () => {
  it('庫存足夠時可做', () => {
    expect(missingFor(threeCup, ENOUGH, TODAY)).toEqual([])
    expect(isMakeable(threeCup, ENOUGH, TODAY)).toBe(true)
  })

  it('庫存不足時不可做，列出需要、現有與差額', () => {
    const inventory = [...ENOUGH.filter((b) => b.ingredient_id !== 'chicken'), batch('chicken', 200)]
    expect(missingFor(threeCup, inventory, TODAY)).toEqual([
      { ingredient: chicken, isSeasoning: false, need: 300, have: 200, short: 100 },
    ])
    expect(isMakeable(threeCup, inventory, TODAY)).toBe(false)
  })

  it('完全沒有庫存時 have 為 0', () => {
    const inventory = ENOUGH.filter((b) => b.ingredient_id !== 'basil')
    expect(missingFor(threeCup, inventory, TODAY)).toEqual([
      { ingredient: basil, isSeasoning: false, need: 1, have: 0, short: 1 },
    ])
  })

  it('食材已過期時不計入，視為缺少', () => {
    const inventory = [...ENOUGH.filter((b) => b.ingredient_id !== 'chicken'), batch('chicken', 500, '2026-10-12')]
    expect(missingFor(threeCup, inventory, TODAY)).toEqual([
      { ingredient: chicken, isSeasoning: false, need: 300, have: 0, short: 300 },
    ])
  })

  it('今天到期的批次仍有效', () => {
    const inventory = [...ENOUGH.filter((b) => b.ingredient_id !== 'chicken'), batch('chicken', 300, TODAY)]
    expect(isMakeable(threeCup, inventory, TODAY)).toBe(true)
  })

  it('缺調味料時不可做，只標示調味料、不帶數量', () => {
    const inventory = ENOUGH.filter((b) => b.ingredient_id !== 'sesame')
    expect(missingFor(threeCup, inventory, TODAY)).toEqual([{ ingredient: sesame, isSeasoning: true }])
  })

  it('調味料已過期或數量為 0 視為沒有', () => {
    const expired = [...ENOUGH.filter((b) => b.ingredient_id !== 'soy'), batch('soy', 1, '2026-10-01')]
    expect(missingFor(threeCup, expired, TODAY)).toEqual([{ ingredient: soy, isSeasoning: true }])
    const empty = [...ENOUGH.filter((b) => b.ingredient_id !== 'soy'), batch('soy', 0)]
    expect(missingFor(threeCup, empty, TODAY)).toEqual([{ ingredient: soy, isSeasoning: true }])
  })

  it('調味料只看有沒有，不比較數量（就算食譜誤帶數量）', () => {
    const recipe: RecipeForCheck = { lines: [{ ingredient: soy, quantity: 100 }] }
    expect(isMakeable(recipe, [batch('soy', 0.1)], TODAY)).toBe(true)
  })

  it('同食材多批次合併計算', () => {
    const inventory = [
      ...ENOUGH.filter((b) => b.ingredient_id !== 'chicken'),
      batch('chicken', 100, '2026-10-14'),
      batch('chicken', 150, '2026-10-20'),
      batch('chicken', 50, '2026-11-01'),
    ]
    expect(isMakeable(threeCup, inventory, TODAY)).toBe(true)
  })

  it('多批次合併時，已過期的批次不算', () => {
    const inventory = [
      ...ENOUGH.filter((b) => b.ingredient_id !== 'chicken'),
      batch('chicken', 200, '2026-10-20'),
      batch('chicken', 200, '2026-10-10'),
    ]
    expect(missingFor(threeCup, inventory, TODAY)).toEqual([
      { ingredient: chicken, isSeasoning: false, need: 300, have: 200, short: 100 },
    ])
  })

  it('小數加總不受浮點誤差影響', () => {
    const recipe: RecipeForCheck = { lines: [{ ingredient: { ...basil, id: 'cabbage' }, quantity: 0.8 }] }
    expect(isMakeable(recipe, [batch('cabbage', 0.7), batch('cabbage', 0.1)], TODAY)).toBe(true)
  })

  it('同時缺多項時全部列出', () => {
    expect(missingFor(threeCup, [], TODAY).map((m) => m.ingredient.name)).toEqual([
      '雞胸肉',
      '老薑',
      '九層塔',
      '醬油',
      '麻油',
    ])
  })

  it('沒有綁任何食材的食譜可做', () => {
    expect(isMakeable({ lines: [] }, [], TODAY)).toBe(true)
  })
})

describe('validStockByIngredient', () => {
  it('只加總有效批次', () => {
    const totals = validStockByIngredient(
      [batch('chicken', 100), batch('chicken', 50), batch('chicken', 999, '2026-10-01'), batch('ginger', 0)],
      TODAY,
    )
    expect(totals.get('chicken')).toBe(150)
    expect(totals.has('ginger')).toBe(false)
  })
})

describe('usesExpiring', () => {
  it('用到 3 天內到期的有效食材時為 true', () => {
    const inventory = [...ENOUGH, batch('basil', 1, '2026-10-16')]
    expect(usesExpiring(threeCup, inventory, TODAY)).toBe(true)
  })

  it('今天到期也算', () => {
    expect(usesExpiring(threeCup, [batch('chicken', 100, TODAY)], TODAY)).toBe(true)
  })

  it('已過期、第 4 天以後、數量為 0 都不算', () => {
    expect(usesExpiring(threeCup, [batch('chicken', 100, '2026-10-12')], TODAY)).toBe(false)
    expect(usesExpiring(threeCup, [batch('chicken', 100, '2026-10-17')], TODAY)).toBe(false)
    expect(usesExpiring(threeCup, [batch('chicken', 0, '2026-10-14')], TODAY)).toBe(false)
  })

  it('調味料快到期不算', () => {
    expect(usesExpiring(threeCup, [batch('soy', 1, '2026-10-14')], TODAY)).toBe(false)
  })

  it('沒用到的食材快到期不算', () => {
    expect(usesExpiring(threeCup, [batch('egg', 5, '2026-10-14')], TODAY)).toBe(false)
  })
})

describe('sortForMenu', () => {
  it('食材足夠在前，各組內建議優先吃在前，再依名稱', () => {
    const items = [
      { name: 'B 缺', short: true, usesExpiring: false },
      { name: 'A 夠', short: false, usesExpiring: false },
      { name: 'C 缺優先', short: true, usesExpiring: true },
      { name: 'D 夠優先', short: false, usesExpiring: true },
      { name: 'A 缺', short: true, usesExpiring: false },
    ]
    expect(sortForMenu(items).map((i) => i.name)).toEqual(['D 夠優先', 'A 夠', 'C 缺優先', 'A 缺', 'B 缺'])
  })
})
